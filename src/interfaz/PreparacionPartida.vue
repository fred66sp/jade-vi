<script lang="ts">
/**
 * Preparación de partida de Jade VI: componente controlado que lee las
 * preferencias, emite cambios parciales y pide empezar la partida.
 */
import { defineComponent, type PropType } from "vue";
import {
  COLORES,
  type ColorElegido,
  MODOS_JUEGO,
  type ModoJuego,
  PERSONAJES_HUMANOS,
  type PersonajeHumano,
} from "../dominio/index.ts";
import { NIVELES_IA, type NivelIa } from "../ia/index.ts";
import { type Bando, type TipoPieza, VARIANTES, type VarianteId } from "../motor/index.ts";
import type { Apariencia, Preferencias } from "../persistencia/index.ts";
import { imagenPieza, RETRATO_PERSONAJE, RETRATO_RIVAL } from "./arte.ts";
import Icono, { type NombreIcono } from "./Icono.vue";
import { RITMO_CONFIGURACION, type RitmoDemo } from "./demo-tablero.ts";
import type { FichaReferencia } from "./fichas.ts";
import { vRevelar } from "./revelar.ts";
import TableroDemo from "./TableroDemo.vue";
import { type ClaveTexto, t } from "./textos.ts";

interface VarianteVista {
  readonly id: VarianteId;
  readonly nombre: string;
  readonly descripcion: string;
  readonly promociones: string;
  readonly piezas: readonly string[];
}

interface ColorVista {
  readonly id: ColorElegido;
  readonly nombre: string;
  readonly piezas: readonly string[];
}

interface ModoVista {
  readonly id: ModoJuego;
  readonly nombre: string;
  readonly descripcion: string;
  readonly icono: NombreIcono;
}

interface RetratoVista<T extends string> {
  readonly id: T;
  readonly nombre: string;
  readonly descripcion: string;
  readonly retrato: string;
}

interface PersonajeVista {
  readonly id: PersonajeHumano;
  readonly nombre: string;
  readonly previa: string;
  readonly retrato: string;
}

interface DatoResumen {
  readonly etiqueta: string;
  readonly valor: string;
}

const PIEZAS_POR_COLOR: Readonly<Record<ColorElegido, readonly string[]>> = {
  blancas: [imagenPieza("blancas", "K")],
  negras: [imagenPieza("negras", "K")],
  aleatorio: [imagenPieza("blancas", "K"), imagenPieza("negras", "K")],
};

const OPCIONES_APARIENCIA: readonly { readonly id: Apariencia; readonly clave: ClaveTexto }[] = [
  { id: "", clave: "config.apariencia.auto" },
  { id: "light", clave: "config.apariencia.claro" },
  { id: "dark", clave: "config.apariencia.oscuro" },
];

export default defineComponent({
  name: "PreparacionPartida",
  components: { Icono, TableroDemo },
  directives: { revelar: vRevelar },
  props: {
    preferencias: { type: Object as PropType<Preferencias>, required: true },
  },
  emits: {
    cambiar: (cambio: Partial<Preferencias>): boolean =>
      typeof cambio === "object" && cambio !== null && Object.keys(cambio).length > 0,
    empezar: (): boolean => true,
    "abrir-ficha": (ficha: FichaReferencia): boolean =>
      (ficha.tipo === "personaje" || ficha.tipo === "rival") && typeof ficha.id === "string",
  },
  computed: {
    variantes(): readonly VarianteVista[] {
      return Object.values(VARIANTES).map((variante) => ({
        id: variante.id,
        nombre: variante.nombre,
        descripcion: t(`config.variante.desc.${variante.id}` as ClaveTexto),
        promociones: t("config.variante.promociones", {
          piezas: variante.promociones.map((pieza) => t(`pieza.${pieza}` as ClaveTexto)).join(", "),
        }),
        piezas: [...variante.filaPrincipal].map((tipo) => imagenPieza("blancas", tipo as TipoPieza)),
      }));
    },
    colores(): readonly ColorVista[] {
      return COLORES.map((color) => ({
        id: color,
        nombre: t(`config.color.${color}` as ClaveTexto),
        piezas: PIEZAS_POR_COLOR[color],
      }));
    },
    modos(): readonly ModoVista[] {
      return MODOS_JUEGO.map((modo) => ({
        id: modo,
        nombre: t(`modo.${modo}` as ClaveTexto),
        descripcion: t(`modo.${modo}.desc` as ClaveTexto),
        icono: modo,
      }));
    },
    personajes(): readonly PersonajeVista[] {
      return PERSONAJES_HUMANOS.map((personaje) => ({
        id: personaje,
        nombre: t(`personaje.${personaje}` as ClaveTexto),
        previa: t(`personaje.${personaje}.previa` as ClaveTexto),
        retrato: RETRATO_PERSONAJE[personaje],
      }));
    },
    niveles(): readonly RetratoVista<NivelIa>[] {
      return NIVELES_IA.map((nivel) => ({
        id: nivel,
        nombre: t(`rival.${nivel}`),
        descripcion: t(`nivel.${nivel}.desc` as ClaveTexto),
        retrato: RETRATO_RIVAL[nivel],
      }));
    },
    personajeElegido(): PersonajeVista {
      const elegido =
        this.personajes.find((item) => item.id === this.preferencias.personaje) ?? this.personajes[0];
      return elegido as PersonajeVista;
    },
    rivalElegido(): RetratoVista<NivelIa> {
      const elegido = this.niveles.find((item) => item.id === this.preferencias.nivel) ?? this.niveles[0];
      return elegido as RetratoVista<NivelIa>;
    },
    apariencias(): readonly { readonly id: Apariencia; readonly nombre: string }[] {
      return OPCIONES_APARIENCIA.map((opcion) => ({ id: opcion.id, nombre: t(opcion.clave) }));
    },
    varianteElegida(): VarianteVista {
      const elegida =
        this.variantes.find((item) => item.id === this.preferencias.variante) ?? this.variantes[0];
      return elegida as VarianteVista;
    },
    orientacionPrevia(): Bando {
      return this.preferencias.color === "negras" ? "negras" : "blancas";
    },
    ritmoConfiguracion(): RitmoDemo {
      return RITMO_CONFIGURACION;
    },
    resumenDatos(): readonly DatoResumen[] {
      return [
        { etiqueta: t("config.resumen.variante"), valor: this.varianteElegida.nombre },
        {
          etiqueta: t("config.resumen.modalidad"),
          valor: t(`modo.${this.preferencias.modo}` as ClaveTexto),
        },
        {
          etiqueta: t("config.resumen.dificultad"),
          valor: t(`nivel.${this.preferencias.nivel}` as ClaveTexto),
        },
        {
          etiqueta: t("config.resumen.color"),
          valor: t(`config.color.${this.preferencias.color}` as ClaveTexto),
        },
      ];
    },
  },
  methods: {
    t,
    emitir(cambio: Partial<Preferencias>): void {
      this.$emit("cambiar", cambio);
    },
    alCambiarCasilla(campo: "ayudas" | "sonido", evento: Event): void {
      const origen = evento.target as HTMLInputElement | null;
      this.emitir({ [campo]: origen?.checked === true } as Partial<Preferencias>);
    },
    empezar(): void {
      this.$emit("empezar");
    },
    abrirFichaPersonaje(personaje: PersonajeHumano): void {
      this.$emit("abrir-ficha", { tipo: "personaje", id: personaje });
    },
    abrirFichaRival(nivel: NivelIa): void {
      this.$emit("abrir-ficha", { tipo: "rival", id: nivel });
    },
  },
});
</script>

<template>
  <div class="preparacion">
    <div class="preparacion-opciones">
      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.variante") }}</legend>
        <div v-revelar.grupo class="rejilla variantes">
          <label
            v-for="variante in variantes"
            :key="variante.id"
            class="tarjeta variante"
            :class="{ seleccionada: preferencias.variante === variante.id }"
            :data-variante="variante.id"
          >
            <input
              class="control"
              type="radio"
              name="variante"
              :value="variante.id"
              :checked="preferencias.variante === variante.id"
              @change="emitir({ variante: variante.id })"
            >
            <span class="tarjeta-cabecera">
              <span class="tarjeta-nombre">{{ variante.nombre }}</span>
              <span v-if="preferencias.variante === variante.id" class="chip seleccion">
                <span aria-hidden="true">◆</span>
                {{ t("inicio.seleccionado") }}
              </span>
            </span>
            <span class="variante-fila" aria-hidden="true">
              <img
                v-for="(pieza, indice) in variante.piezas"
                :key="indice"
                class="variante-pieza"
                :src="pieza"
                alt=""
                width="256"
                height="360"
                loading="lazy"
                decoding="async"
              >
            </span>
            <span class="tarjeta-desc">{{ variante.descripcion }}</span>
            <span class="etiquetas">
              <span class="chip">{{ variante.promociones }}</span>
            </span>
          </label>
        </div>
      </fieldset>

      <div class="rejilla-selectores">
        <fieldset class="seccion panel panel-color">
          <legend class="etiqueta">{{ t("config.color") }}</legend>
          <div class="color-contenido">
            <div v-revelar.grupo class="colores">
              <label
                v-for="color in colores"
                :key="color.id"
                class="tarjeta color-tarjeta"
                :class="{ seleccionada: preferencias.color === color.id }"
                :data-color="color.id"
              >
                <input
                  class="control"
                  type="radio"
                  name="color"
                  :value="color.id"
                  :checked="preferencias.color === color.id"
                  @change="emitir({ color: color.id })"
                >
                <span v-if="preferencias.color === color.id" class="distintivo" aria-hidden="true">◆</span>
                <span class="color-piezas" aria-hidden="true">
                  <img
                    v-for="(pieza, indice) in color.piezas"
                    :key="indice"
                    class="color-pieza"
                    :class="{ dual: color.piezas.length > 1 }"
                    :src="pieza"
                    alt=""
                    width="256"
                    height="360"
                    loading="lazy"
                    decoding="async"
                  >
                </span>
                <span class="tarjeta-nombre">{{ color.nombre }}</span>
                <span v-if="preferencias.color === color.id" class="sr-only">
                  {{ t("inicio.seleccionado") }}
                </span>
              </label>
            </div>
            <p class="nota">{{ t("config.colorNota") }}</p>
          </div>
        </fieldset>

        <fieldset class="seccion panel">
          <legend class="etiqueta">{{ t("config.modo") }}</legend>
          <div v-revelar.grupo class="modos">
            <label
              v-for="modo in modos"
              :key="modo.id"
              class="tarjeta modo-tarjeta"
              :class="{ seleccionada: preferencias.modo === modo.id }"
              :data-modo="modo.id"
            >
              <input
                class="control"
                type="radio"
                name="modo"
                :value="modo.id"
                :checked="preferencias.modo === modo.id"
                @change="emitir({ modo: modo.id })"
              >
              <span class="modo-cabecera">
                <span class="modo-icono" aria-hidden="true">
                  <Icono :nombre="modo.icono" />
                </span>
                <span class="tarjeta-nombre">{{ modo.nombre }}</span>
                <span v-if="preferencias.modo === modo.id" class="distintivo" aria-hidden="true">◆</span>
              </span>
              <span class="tarjeta-desc">{{ modo.descripcion }}</span>
              <span v-if="preferencias.modo === modo.id" class="sr-only">
                {{ t("inicio.seleccionado") }}
              </span>
            </label>
          </div>
        </fieldset>
      </div>

      <fieldset class="seccion panel personalidades">
        <legend class="etiqueta">{{ t("config.personaje") }}</legend>
        <div v-revelar.grupo class="rejilla retratos">
          <button
            v-for="personaje in personajes"
            :key="personaje.id"
            class="tarjeta retrato-tarjeta"
            :class="{ seleccionada: preferencias.personaje === personaje.id }"
            :data-personaje="personaje.id"
            type="button"
            :aria-pressed="preferencias.personaje === personaje.id"
            aria-haspopup="dialog"
            @click="abrirFichaPersonaje(personaje.id)"
          >
            <span class="retrato-marco">
              <img
                class="retrato-opcion"
                :src="personaje.retrato"
                :alt="t('retrato.personaje', { personaje: personaje.nombre })"
                width="434"
                height="362"
                loading="lazy"
                decoding="async"
              >
              <span v-if="preferencias.personaje === personaje.id" class="distintivo" aria-hidden="true"
                >◆</span
              >
            </span>
            <span class="tarjeta-nombre">{{ personaje.nombre }}</span>
            <span v-if="preferencias.personaje === personaje.id" class="sr-only">
              {{ t("inicio.seleccionado") }}
            </span>
          </button>
        </div>
      </fieldset>

      <fieldset class="seccion panel adversarios">
        <legend class="etiqueta">{{ t("config.nivel") }}</legend>
        <div v-revelar.grupo class="rejilla retratos">
          <button
            v-for="nivel in niveles"
            :key="nivel.id"
            class="tarjeta retrato-tarjeta"
            :class="{ seleccionada: preferencias.nivel === nivel.id }"
            :data-nivel="nivel.id"
            type="button"
            :aria-pressed="preferencias.nivel === nivel.id"
            aria-haspopup="dialog"
            @click="abrirFichaRival(nivel.id)"
          >
            <span class="retrato-marco">
              <img
                class="retrato-opcion"
                :src="nivel.retrato"
                :alt="t('retrato.rival', { rival: nivel.nombre })"
                width="434"
                height="362"
                loading="lazy"
                decoding="async"
              >
              <span v-if="preferencias.nivel === nivel.id" class="distintivo" aria-hidden="true">◆</span>
            </span>
            <span class="tarjeta-nombre">{{ nivel.nombre }}</span>
            <span class="retrato-nivel">{{ t(`nivel.${nivel.id}` as ClaveTexto) }}</span>
            <span v-if="preferencias.nivel === nivel.id" class="sr-only">
              {{ t("inicio.seleccionado") }}
            </span>
          </button>
        </div>
      </fieldset>

      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.ajustes") }}</legend>
        <div class="ajustes-rejilla">
          <label class="interruptor" :class="{ seleccionada: preferencias.ayudas }">
            <input
              class="control"
              type="checkbox"
              role="switch"
              name="ayudas"
              :aria-checked="preferencias.ayudas ? 'true' : 'false'"
              :checked="preferencias.ayudas"
              @change="alCambiarCasilla('ayudas', $event)"
            >
            <span class="interruptor-texto">
              <span class="opcion-nombre">{{ t("config.ayudas") }}</span>
              <span class="opcion-desc">{{ t("config.ayudasDesc") }}</span>
            </span>
            <span class="interruptor-control">
              <span class="interruptor-pista" aria-hidden="true">
                <span class="interruptor-bola" />
              </span>
            </span>
          </label>

          <label class="interruptor" :class="{ seleccionada: preferencias.sonido }">
            <input
              class="control"
              type="checkbox"
              role="switch"
              name="sonido"
              :aria-checked="preferencias.sonido ? 'true' : 'false'"
              :checked="preferencias.sonido"
              @change="alCambiarCasilla('sonido', $event)"
            >
            <span class="interruptor-texto">
              <span class="opcion-nombre">{{ t("config.sonido") }}</span>
              <span class="opcion-desc">{{ t("config.sonidoDesc") }}</span>
            </span>
            <span class="interruptor-control">
              <span class="interruptor-pista" aria-hidden="true">
                <span class="interruptor-bola" />
              </span>
            </span>
          </label>

          <fieldset class="ajuste-apariencia">
            <legend class="opcion-nombre">{{ t("config.apariencia") }}</legend>
            <div class="segmentado">
              <label
                v-for="apariencia in apariencias"
                :key="apariencia.id || 'auto'"
                class="segmento"
                :class="{ seleccionada: preferencias.apariencia === apariencia.id }"
              >
                <input
                  class="control"
                  type="radio"
                  name="apariencia"
                  :value="apariencia.id"
                  :checked="preferencias.apariencia === apariencia.id"
                  @change="emitir({ apariencia: apariencia.id })"
                >
                <span>{{ apariencia.nombre }}</span>
              </label>
            </div>
          </fieldset>
        </div>
      </fieldset>
    </div>

    <fieldset class="seccion panel resumen">
      <legend class="etiqueta">{{ t("config.duelo") }}</legend>

      <div class="previa-personajes">
        <figure class="previa-personaje previa-humano">
          <button
            class="previa-retrato-boton"
            type="button"
            :aria-label="t('ficha.abrir', { personaje: personajeElegido.nombre })"
            aria-haspopup="dialog"
            @click="abrirFichaPersonaje(personajeElegido.id)"
          >
            <img
              class="previa-retrato"
              :src="personajeElegido.retrato"
              :alt="t('retrato.personaje', { personaje: personajeElegido.nombre })"
              width="434"
              height="362"
              decoding="async"
            >
          </button>
          <figcaption class="previa-texto">
            <strong class="previa-nombre">{{ personajeElegido.nombre }}</strong>
            <span class="previa-desc">{{ personajeElegido.previa }}</span>
          </figcaption>
        </figure>

        <figure class="previa-personaje previa-rival">
          <button
            class="previa-retrato-boton"
            type="button"
            :aria-label="t('ficha.abrir', { personaje: rivalElegido.nombre })"
            aria-haspopup="dialog"
            @click="abrirFichaRival(rivalElegido.id)"
          >
            <img
              class="previa-retrato"
              :src="rivalElegido.retrato"
              :alt="t('retrato.rival', { rival: rivalElegido.nombre })"
              width="434"
              height="362"
              decoding="async"
            >
          </button>
          <figcaption class="previa-texto">
            <strong class="previa-nombre">{{ rivalElegido.nombre }}</strong>
            <span class="chip previa-nivel">{{ t(`nivel.${rivalElegido.id}` as ClaveTexto) }}</span>
            <span class="previa-desc">{{ rivalElegido.descripcion }}</span>
          </figcaption>
        </figure>
      </div>

      <figure
        class="previa-tablero"
        :aria-label="t('config.variante.previa', { nombre: varianteElegida.nombre })"
      >
        <TableroDemo
          :variante="varianteElegida.id"
          :orientacion="orientacionPrevia"
          :ritmo="ritmoConfiguracion"
        />
      </figure>

      <dl class="resumen-datos">
        <div v-for="dato in resumenDatos" :key="dato.etiqueta" class="resumen-dato">
          <dt>{{ dato.etiqueta }}</dt>
          <dd>{{ dato.valor }}</dd>
        </div>
      </dl>

      <button type="button" class="boton primario resumen-empezar" @click="empezar">
        {{ t("config.empezar") }}
      </button>
    </fieldset>
  </div>
</template>

<style scoped>
.preparacion {
  --panel-1: var(--jv-jade-panel-1);
  --panel-2: var(--jv-jade-panel-2);
  --panel-3: var(--jv-jade-panel-3);
  --panel-texto: var(--jv-jade-panel-text);
  --panel-texto-suave: var(--jv-jade-panel-text-soft);
  --panel-oro: var(--jv-jade-panel-gold);
  --panel-textura: var(--jv-textura-jade);
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 0.72fr);
  align-items: start;
  gap: 0.9rem;
  padding-block: 0.15rem 0.5rem;
  min-width: 0;
}

.preparacion-opciones {
  display: grid;
  gap: 0.7rem;
  min-width: 0;
}

.seccion {
  margin: 0;
  padding: 0.85rem 0.85rem 0.9rem;
  min-width: 0;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 54%, transparent);
  border-radius: var(--jv-radius-l);
  background:
    var(--jv-grano),
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--panel-1) 50%, transparent),
      color-mix(in srgb, var(--panel-3) 58%, transparent)
    ),
    var(--panel-textura) center / 190px repeat,
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-gold-bright) 16%, transparent),
      transparent 58%
    ),
    linear-gradient(165deg, var(--panel-1) 0%, var(--panel-2) 52%, var(--panel-3) 100%);
  background-blend-mode: soft-light, normal, soft-light, normal, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 32%, transparent),
    inset 0 0 22px rgba(0, 0, 0, 0.26),
    var(--jv-shadow-soft);
  color: var(--panel-texto);
}

.seccion > legend {
  padding: 0.14rem 0.6rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 46%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-3) 90%, var(--jv-lacquer));
  color: var(--panel-oro);
  font-size: 0.78rem;
  letter-spacing: 0.12em;
}

.seccion.adversarios {
  --panel-1: #742821;
  --panel-2: #521814;
  --panel-3: #320c0a;
  --panel-texto: #fbf0dd;
  --panel-texto-suave: #f0d9be;
  --panel-oro: #f3d89a;
  --panel-textura: var(--jv-textura-cinabrio);
}

.seccion .etiqueta,
.resumen .etiqueta {
  color: var(--panel-oro);
}

.rejilla {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
}

.variantes {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 0.55rem;
}

.variante {
  gap: 0.35rem;
  padding: 0.6rem 0.6rem 0.55rem;
  text-align: left;
}

.tarjeta-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.4rem;
  min-height: 1.7rem;
}

.variante-fila {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  align-items: end;
  gap: 2px;
  padding: 0.25rem 0.3rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 32%, transparent);
  border-radius: var(--jv-radius-s);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--jv-board-light) 16%, transparent),
    color-mix(in srgb, var(--panel-3) 62%, transparent)
  );
}

.variante-pieza {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 256 / 360;
  object-fit: contain;
}

.etiquetas {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-top: auto;
}

.rejilla-selectores {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.25fr);
  gap: 0.7rem;
  align-items: start;
  min-width: 0;
}

.colores {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 0.45rem;
}

.modos {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 0.45rem;
}

.tarjeta,
.opcion,
.interruptor {
  position: relative;
  display: flex;
  min-width: 0;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 30%, transparent);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--panel-3) 46%, transparent);
  color: var(--panel-texto);
  cursor: pointer;
  transition:
    border-color var(--jv-dur-micro) var(--jv-curva),
    background-color var(--jv-dur-micro) var(--jv-curva),
    box-shadow var(--jv-dur-micro) var(--jv-curva),
    transform var(--jv-dur-micro) var(--jv-curva);
}

.tarjeta {
  flex-direction: column;
  min-height: 100%;
}

.tarjeta-nombre {
  background-image: none;
  color: var(--panel-oro);
  font-family: var(--jv-font);
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: break-word;
  -webkit-text-fill-color: currentColor;
}

.tarjeta-desc,
.opcion-desc,
.nota {
  color: var(--panel-texto-suave);
  font-size: 0.875rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.nota {
  margin: 0.5rem 0 0;
}

.color-contenido {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
}

.color-contenido .nota {
  margin: 0;
}

.color-tarjeta {
  position: relative;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  padding: 0.5rem 0.25rem 0.45rem;
  text-align: center;
}

.color-piezas {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 3.15rem;
}

.color-pieza {
  display: block;
  height: 3rem;
  width: auto;
  max-width: 100%;
  object-fit: contain;
}

.color-pieza.dual {
  height: 2.2rem;
  margin-inline: -0.2rem;
}

.modo-tarjeta {
  gap: 0.25rem;
  padding: 0.5rem 0.55rem 0.5rem;
  text-align: left;
}

.modo-cabecera {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
}

.modo-icono {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 42%, transparent);
  border-radius: 50%;
  background: color-mix(in srgb, var(--panel-3) 55%, transparent);
  color: var(--panel-oro);
}

.modo-icono .icono {
  width: 18px;
  height: 18px;
}

.modo-cabecera .tarjeta-nombre {
  flex: 1;
  min-width: 0;
}

.distintivo {
  display: grid;
  place-items: center;
  flex: none;
  width: 20px;
  height: 20px;
  border: 1px solid var(--panel-oro);
  border-radius: 50%;
  background: radial-gradient(circle at 35% 25%, #f7e6b9, #b98a3a 70%);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
  color: #23170a;
  font-size: 0.56rem;
  line-height: 1;
  text-shadow: none;
}

.retratos {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 0.5rem;
}

.retrato-tarjeta {
  align-items: center;
  gap: 0.22rem;
  padding: 0.45rem 0.35rem 0.5rem;
  text-align: center;
}

.seccion .retrato-tarjeta:focus-visible {
  outline: 3px solid var(--panel-oro);
  outline-offset: 2px;
  z-index: 2;
}

.retrato-marco {
  position: relative;
  display: block;
  width: min(100%, 104px);
  padding: 3px;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 46%, transparent);
  border-radius: calc(var(--jv-radius-m) + 2px);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--panel-oro) 20%, transparent), transparent 55%),
    color-mix(in srgb, var(--panel-3) 60%, transparent);
  box-shadow: 0 8px 16px -12px rgba(0, 0, 0, 0.85);
}

.retrato-opcion {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 434 / 362;
  object-fit: cover;
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface-3);
}

.retrato-marco .distintivo,
.color-tarjeta .distintivo {
  position: absolute;
  top: 0.28rem;
  right: 0.28rem;
}

.retrato-tarjeta .tarjeta-nombre {
  font-family: var(--jv-font-display);
  font-size: 0.92rem;
  line-height: 1.5;
}

.retrato-nivel {
  color: var(--panel-oro);
  font-family: var(--jv-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.3;
  text-transform: uppercase;
}

.variante .chip,
.resumen .chip {
  padding: 0.08rem 0.4rem;
  border-color: color-mix(in srgb, var(--panel-oro) 42%, transparent);
  background: color-mix(in srgb, var(--panel-3) 55%, transparent);
  color: var(--panel-texto);
  font-size: 0.7rem;
  line-height: 1.35;
}

.seleccion {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-color: var(--panel-oro);
  color: var(--panel-oro);
}

.seleccion > span {
  font-size: 0.55rem;
}

.ajustes-rejilla {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55rem;
}

.interruptor {
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.5rem 0.6rem;
  text-align: left;
}

.interruptor-texto {
  display: grid;
  gap: 0.08rem;
  min-width: 0;
}

.opcion-nombre {
  color: var(--panel-oro);
  font-family: var(--jv-font);
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1.3;
}

.interruptor-control {
  display: grid;
  justify-items: center;
  flex: none;
  gap: 0.16rem;
}

.interruptor-pista {
  position: relative;
  display: block;
  width: 44px;
  height: 24px;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 52%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-3) 78%, var(--jv-lacquer));
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.45);
  transition:
    background-color var(--jv-dur-micro) ease,
    border-color var(--jv-dur-micro) ease;
}

.interruptor-bola {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 25%, #f7e6b9, #b98a3a 72%);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.55);
  transition: transform var(--jv-dur-micro) var(--jv-curva);
}

.interruptor input:checked ~ .interruptor-control .interruptor-pista {
  border-color: var(--panel-oro);
  background: color-mix(in srgb, var(--jv-accent-jade) 52%, var(--panel-3));
}

.interruptor input:checked ~ .interruptor-control .interruptor-bola {
  transform: translateX(20px);
}

.ajuste-apariencia {
  display: grid;
  grid-column: 1 / -1;
  gap: 0.3rem;
  min-width: 0;
  margin: 0;
  padding: 0.45rem 0.55rem 0.55rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 30%, transparent);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--panel-3) 46%, transparent);
}

.ajuste-apariencia > legend {
  padding: 0 0.35rem;
}

.segmentado {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.22rem;
  padding: 0.2rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 28%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-3) 70%, transparent);
}

.segmento {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 34px;
  padding: 0.25rem 0.35rem;
  border: 1px solid transparent;
  border-radius: 999px;
  color: var(--panel-texto-suave);
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition:
    border-color var(--jv-dur-micro) ease,
    background-color var(--jv-dur-micro) ease,
    color var(--jv-dur-micro) ease;
}

.segmento:hover:not(.seleccionada) {
  border-color: color-mix(in srgb, var(--panel-oro) 44%, transparent);
  color: var(--panel-texto);
}

.segmento.seleccionada {
  border-color: var(--panel-oro);
  background: color-mix(in srgb, var(--panel-1) 72%, var(--jv-lacquer));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--panel-oro) 48%, transparent),
    0 4px 10px -8px rgba(0, 0, 0, 0.8);
  color: var(--panel-oro);
}

.control {
  position: absolute;
  top: 0.35rem;
  left: 0.35rem;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
}

.resumen {
  display: grid;
  gap: 0.85rem;
  align-content: start;
  padding: 0.85rem 0.85rem 0.95rem;
  border-color: color-mix(in srgb, var(--panel-oro) 66%, transparent);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 38%, transparent),
    inset 0 0 26px rgba(0, 0, 0, 0.3),
    var(--jv-shadow);
}

.previa-personajes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: 0.5rem;
}

.previa-personaje {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 0.55rem;
  min-width: 0;
  margin: 0;
  padding: 0.6rem 0.4rem 0.65rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 56%, transparent);
  border-radius: var(--jv-radius-m);
  background:
    var(--jv-grano),
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--panel-1) 88%, var(--jv-lacquer)),
      color-mix(in srgb, var(--panel-3) 84%, var(--jv-lacquer))
    );
  background-blend-mode: soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 28%, transparent),
    inset 0 0 18px rgba(0, 0, 0, 0.26),
    var(--jv-shadow-soft);
  text-align: center;
}

.previa-rival {
  --panel-1: #742821;
  --panel-2: #521814;
  --panel-3: #320c0a;
  --panel-texto: #fbf0dd;
  --panel-texto-suave: #f0d9be;
  --panel-oro: #f3d89a;
}

.previa-retrato-boton {
  display: block;
  width: min(100%, 112px);
  padding: 0;
  border: 0;
  border-radius: var(--jv-radius-s);
  background: none;
  line-height: 0;
}

.previa-retrato-boton:focus-visible {
  outline: 3px solid var(--panel-oro);
  outline-offset: 3px;
}

.previa-retrato {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 434 / 362;
  object-fit: cover;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 64%, transparent);
  border-radius: var(--jv-radius-s);
  background: var(--jv-surface-3);
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--panel-3) 60%, transparent),
    0 8px 16px -10px rgba(0, 0, 0, 0.7);
}

.previa-texto {
  display: grid;
  justify-items: center;
  gap: 0.18rem;
  min-width: 0;
}

.previa-nombre {
  color: var(--panel-oro);
  font-family: var(--jv-font-display);
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.previa-desc {
  color: var(--panel-texto-suave);
  font-family: var(--jv-font);
  font-size: 0.82rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.resumen .previa-nivel {
  padding: 0.04rem 0.38rem;
  border-color: color-mix(in srgb, var(--panel-oro) 58%, transparent);
  background: color-mix(in srgb, var(--panel-3) 58%, transparent);
  color: var(--panel-oro);
  font-size: 0.7rem;
}

.previa-tablero {
  display: block;
  width: 100%;
  max-width: 360px;
  margin-inline: auto;
  padding: clamp(0.4rem, 0.9vw, 0.55rem);
  border: 1px solid color-mix(in srgb, var(--panel-oro) 52%, transparent);
  border-radius: var(--jv-radius-l);
  background:
    var(--jv-grano),
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 18%, transparent),
      transparent 64%
    ),
    var(--jv-textura-madera) center / 150px repeat,
    color-mix(in srgb, var(--panel-3) 72%, var(--jv-lacquer));
  background-blend-mode: soft-light, normal, soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 22%, transparent),
    inset 0 0 22px rgba(0, 0, 0, 0.3),
    var(--jv-shadow-soft);
}

.previa-tablero :deep(.tablero) {
  width: 100%;
  max-width: 340px;
  margin-inline: auto;
}

.resumen-datos {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.35rem 1rem;
  margin: 0;
  padding: 0.55rem 0.7rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 26%, transparent);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--panel-3) 36%, transparent);
}

.resumen-dato {
  display: grid;
  gap: 0.05rem;
  min-width: 0;
}

.resumen-dato dt {
  color: var(--panel-texto-suave);
  font-family: var(--jv-font);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.25;
  text-transform: uppercase;
}

.resumen-dato dd {
  margin: 0;
  color: var(--panel-oro);
  font-family: var(--jv-font);
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.resumen-empezar.boton.primario {
  --boton-textura: var(--jv-boton-jade);
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 46px;
  margin: 0;
  /* El arte del botón deja 3 px de sombra bajo el filete inferior: se compensa para que el texto quede en el centro del marco visible. */
  padding: 0 0.35rem 0.25rem;
  border: 12px solid transparent;
  border-image-source: var(--boton-textura);
  border-image-slice: 20 fill;
  border-image-width: 12px;
  border-image-repeat: stretch;
  border-radius: 0;
  background: none;
  box-shadow: none;
  color: #f0d48e;
  font-family: var(--jv-font);
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1;
  text-align: center;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55);
  transition:
    filter var(--jv-dur-micro) var(--jv-curva),
    transform var(--jv-dur-micro) var(--jv-curva);
}

.resumen-empezar.boton.primario:focus-visible {
  outline: 3px solid var(--jv-jade-panel-gold);
  outline-offset: 3px;
}

.resumen-empezar.boton.primario:hover:not(:disabled) {
  border-color: transparent;
  background: none;
  box-shadow: none;
  filter: brightness(1.13) saturate(1.04);
  transform: translateY(-1px);
}

.resumen-empezar.boton.primario:active:not(:disabled) {
  background: none;
  box-shadow: none;
  filter: brightness(0.98);
  transform: translateY(0);
}

.seccion .tarjeta:hover,
.seccion .opcion:hover,
.seccion .interruptor:hover,
.seccion .segmento:hover {
  border-color: color-mix(in srgb, var(--panel-oro) 72%, transparent);
}

.tarjeta:hover:not(.seleccionada),
.interruptor:hover:not(.seleccionada) {
  background: color-mix(in srgb, var(--panel-2) 58%, transparent);
  transform: translateY(-1px);
}

.tarjeta:active:not(.seleccionada),
.interruptor:active:not(.seleccionada) {
  transform: translateY(0);
}

.seccion .tarjeta:focus-within,
.seccion .opcion:focus-within,
.seccion .interruptor:focus-within,
.seccion .segmento:focus-within {
  outline: 3px solid var(--panel-oro);
  outline-offset: 2px;
  z-index: 2;
}

.tarjeta.seleccionada,
.opcion.seleccionada,
.interruptor.seleccionada {
  border-color: var(--panel-oro);
  background: color-mix(in srgb, var(--panel-1) 72%, var(--jv-lacquer));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--panel-oro) 52%, transparent),
    0 10px 18px -12px rgba(0, 0, 0, 0.85);
}

@media (min-width: 981px) and (min-height: 860px) {
  .resumen {
    position: sticky;
    top: 0.75rem;
  }
}

@media (max-width: 1060px) {
  .rejilla-selectores {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 980px) {
  .preparacion {
    grid-template-columns: minmax(0, 1fr);
  }

  .resumen {
    position: static;
  }
}

@media (max-width: 700px) {
  .retratos {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .preparacion {
    gap: 0.75rem;
    padding-block: 0.1rem 1rem;
  }

  .seccion {
    padding: 0.75rem 0.7rem 0.8rem;
  }

  .variantes {
    grid-template-columns: minmax(0, 1fr);
  }

  .ajustes-rejilla {
    grid-template-columns: minmax(0, 1fr);
  }

  .previa-retrato-boton {
    width: min(100%, 88px);
  }
}

@media (max-width: 460px) {
  .retratos {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .modos {
    grid-template-columns: minmax(0, 1fr);
  }

  .previa-personajes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.4rem;
  }
}
</style>
