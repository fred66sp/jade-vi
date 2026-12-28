<script lang="ts">
/**
 * Tablero de ajedrez 6×6 de Jade VI. Pinta el estado del motor, deriva
 * movimientos legales, jaque y promociones, y emite solo la jugada elegida.
 */
import { defineComponent, type PropType } from "vue";
import {
  type Bando,
  type Celda,
  type EstadoPartida,
  estaEnJaque,
  type Movimiento,
  movimientosLegales,
  type Pieza,
  type PiezaPromocion,
  type TipoPieza,
  varianteDe,
} from "../motor/index.ts";
import { imagenPieza, rutaPublica } from "./arte.ts";
import { type ClaveTexto, t } from "./textos.ts";

const ARCHIVOS = "abcdef" as const;
const CELDA = 90;
const MARGEN = 30;
const CENTRO = CELDA / 2;
const TEXTURA_CASILLA_JADE = rutaPublica("/art/jade-vi/duelo/casilla-jade.webp");
const TEXTURA_CASILLA_MARFIL = rutaPublica("/art/jade-vi/duelo/casilla-marfil.webp");

interface VariantePatron {
  readonly angulo: number;
  readonly espejo: boolean;
  readonly zoom: boolean;
}

const VARIANTES_PATRON: readonly VariantePatron[] = [
  { angulo: 0, espejo: false, zoom: false },
  { angulo: 90, espejo: false, zoom: false },
  { angulo: 180, espejo: false, zoom: false },
  { angulo: 270, espejo: false, zoom: false },
  { angulo: 0, espejo: true, zoom: true },
  { angulo: 90, espejo: true, zoom: true },
  { angulo: 180, espejo: true, zoom: true },
  { angulo: 270, espejo: true, zoom: true },
];

function transformPatron(variante: VariantePatron): string {
  const espejo = variante.espejo ? " translate(90 0) scale(-1 1)" : "";
  const rotacion = variante.angulo === 0 ? "" : ` rotate(${variante.angulo} 45 45)`;
  return `translate(30 30)${espejo}${rotacion}`;
}

function varianteTextura(fila: number, columna: number): number {
  return (fila * 5 + columna * 7 + fila * columna * 3) % VARIANTES_PATRON.length;
}

const CLAVES_PIEZA: Readonly<Record<TipoPieza, ClaveTexto>> = {
  K: "pieza.K",
  Q: "pieza.Q",
  R: "pieza.R",
  B: "pieza.B",
  N: "pieza.N",
  P: "pieza.P",
};

const CLAVES_BANDO: Readonly<Record<Bando, ClaveTexto>> = {
  blancas: "pieza.bando.blancas",
  negras: "pieza.bando.negras",
};

const CLAVES_TURNO: Readonly<Record<Bando, ClaveTexto>> = {
  blancas: "tablero.turno.blancas",
  negras: "tablero.turno.negras",
};

let siguienteId = 0;

interface PromocionPendiente {
  readonly desde: number;
  readonly hasta: number;
  readonly opciones: readonly PiezaPromocion[];
}

interface CeldaVista {
  readonly indice: number;
  readonly visual: number;
  readonly fila: number;
  readonly columna: number;
  readonly x: number;
  readonly y: number;
  readonly casilla: string;
  readonly clara: boolean;
  readonly pieza: Celda;
  readonly etiqueta: string;
  readonly seleccionada: boolean;
  readonly esLegal: boolean;
  readonly esCaptura: boolean;
  readonly esUltima: boolean;
  readonly esJaque: boolean;
  readonly patron: string;
}

interface PatronVista {
  readonly id: string;
  readonly href: string;
  readonly transform: string;
  readonly x: number;
  readonly y: number;
  readonly tam: number;
}

interface PiezaVista {
  readonly indice: number;
  readonly clave: string;
  readonly cx: number;
  readonly cy: number;
  readonly pieza: Pieza;
  readonly animada: boolean;
  readonly etiqueta: string;
  readonly estiloAnimacion: Record<string, string> | undefined;
}

interface OpcionPromocion {
  readonly pieza: PiezaPromocion;
  readonly nombre: string;
  readonly etiqueta: string;
}

function nombreCasilla(indice: number): string {
  const fila = Math.floor(indice / 6);
  const columna = indice % 6;
  return `${ARCHIVOS[columna] ?? "a"}${fila + 1}`;
}

function textoPieza(pieza: Pieza): string {
  return t(CLAVES_PIEZA[pieza.tipo]);
}

function textoPiezaConBando(pieza: Pieza): string {
  return `${textoPieza(pieza)} ${t(CLAVES_BANDO[pieza.bando])}`;
}

export default defineComponent({
  name: "TableroAjedrez",
  props: {
    estado: { type: Object as PropType<EstadoPartida>, required: true },
    orientacion: { type: String as PropType<Bando>, default: "blancas" },
    ultimoMovimiento: { type: Object as PropType<Movimiento | null>, default: null },
    deshabilitado: { type: Boolean, default: false },
    soloLectura: { type: Boolean, default: false },
    compacto: { type: Boolean, default: false },
    animar: { type: Boolean, default: false },
  },
  emits: {
    mover: (movimiento: Movimiento): boolean =>
      movimiento !== null &&
      typeof movimiento === "object" &&
      Number.isInteger(movimiento.desde) &&
      movimiento.desde >= 0 &&
      movimiento.desde < 36 &&
      Number.isInteger(movimiento.hasta) &&
      movimiento.hasta >= 0 &&
      movimiento.hasta < 36 &&
      (movimiento.promocion === null ||
        movimiento.promocion === "Q" ||
        movimiento.promocion === "R" ||
        movimiento.promocion === "B" ||
        movimiento.promocion === "N"),
  },
  data() {
    siguienteId += 1;
    return {
      uid: siguienteId,
      seleccion: null as number | null,
      promocionPendiente: null as PromocionPendiente | null,
    };
  },
  computed: {
    idTitulo(): string {
      return `tablero-titulo-${this.uid}`;
    },
    idDescripcion(): string {
      return `tablero-desc-${this.uid}`;
    },
    idTituloPromocion(): string {
      return `promocion-titulo-${this.uid}`;
    },
    idDescripcionPromocion(): string {
      return `promocion-desc-${this.uid}`;
    },
    idGradienteMarco(): string {
      return `tablero-marco-${this.uid}`;
    },
    idBrilloTablero(): string {
      return `tablero-brillo-${this.uid}`;
    },
    patrones(): readonly PatronVista[] {
      const salida: PatronVista[] = [];
      for (const [indice, variante] of VARIANTES_PATRON.entries()) {
        const transform = transformPatron(variante);
        const tam = variante.zoom ? 108 : 90;
        const offset = variante.zoom ? -9 : 0;
        salida.push({
          id: `tablero-jade-${this.uid}-${indice}`,
          href: TEXTURA_CASILLA_JADE,
          transform,
          x: offset,
          y: offset,
          tam,
        });
        salida.push({
          id: `tablero-marfil-${this.uid}-${indice}`,
          href: TEXTURA_CASILLA_MARFIL,
          transform,
          x: offset,
          y: offset,
          tam,
        });
      }
      return salida;
    },
    descripcion(): string {
      return t("tablero.descripcion", {
        variante: varianteDe(this.estado.variante).nombre,
        turno: t(CLAVES_TURNO[this.estado.turno]),
      });
    },
    legales(): readonly Movimiento[] {
      return movimientosLegales(this.estado);
    },
    enJaque(): boolean {
      return estaEnJaque(this.estado);
    },
    terminal(): boolean {
      return this.estado.terminacion !== null;
    },
    interactivo(): boolean {
      return !this.soloLectura && !this.deshabilitado && !this.terminal && this.promocionPendiente === null;
    },
    movimientosDesdeSeleccion(): readonly Movimiento[] {
      if (this.seleccion === null) return [];
      return this.legales.filter((movimiento) => movimiento.desde === this.seleccion);
    },
    celdas(): CeldaVista[] {
      const destinos = new Set<number>();
      for (const movimiento of this.movimientosDesdeSeleccion) destinos.add(movimiento.hasta);
      const celdas: CeldaVista[] = [];
      for (let visual = 0; visual < 36; visual += 1) {
        const filaVisual = Math.floor(visual / 6);
        const columnaVisual = visual % 6;
        const fila = this.orientacion === "blancas" ? 5 - filaVisual : filaVisual;
        const columna = this.orientacion === "blancas" ? columnaVisual : 5 - columnaVisual;
        const indice = fila * 6 + columna;
        const pieza = this.estado.tablero[indice] ?? null;
        const casilla = nombreCasilla(indice);
        const seleccionada = this.seleccion === indice;
        const esLegal = destinos.has(indice);
        const esCaptura = esLegal && pieza !== null;
        const esUltima =
          this.ultimoMovimiento !== null &&
          (this.ultimoMovimiento.desde === indice || this.ultimoMovimiento.hasta === indice);
        const esJaque =
          this.enJaque && pieza !== null && pieza.tipo === "K" && pieza.bando === this.estado.turno;
        const clara = (fila + columna) % 2 === 0;
        const patron = `${clara ? "tablero-marfil" : "tablero-jade"}-${this.uid}-${varianteTextura(fila, columna)}`;

        const base = pieza
          ? t("tablero.casillaPieza", {
              casilla,
              pieza: textoPieza(pieza),
              bando: t(CLAVES_BANDO[pieza.bando]),
            })
          : t("tablero.casillaVacia", { casilla });
        const marcas: string[] = [];
        if (seleccionada) marcas.push(t("tablero.casillaSeleccionada", { casilla }));
        if (esJaque) marcas.push(t("tablero.casillaJaque", { casilla }));
        if (esCaptura && pieza !== null) {
          marcas.push(t("tablero.casillaCaptura", { casilla, pieza: textoPieza(pieza) }));
        } else if (esLegal) {
          marcas.push(t("tablero.casillaLegal", { casilla }));
        }
        if (esUltima && !seleccionada) marcas.push(t("tablero.casillaUltima", { casilla }));

        celdas.push({
          indice,
          visual,
          fila,
          columna,
          x: MARGEN + columnaVisual * CELDA,
          y: MARGEN + filaVisual * CELDA,
          casilla,
          clara,
          pieza,
          etiqueta: [base, ...marcas].join(". "),
          seleccionada,
          esLegal,
          esCaptura,
          esUltima,
          esJaque,
          patron,
        });
      }
      return celdas;
    },
    piezas(): PiezaVista[] {
      const piezas: PiezaVista[] = [];
      const ultimo = this.ultimoMovimiento;
      const origen = ultimo ? this.celdas.find((celda) => celda.indice === ultimo.desde) : undefined;
      for (const celda of this.celdas) {
        if (celda.pieza === null) continue;
        const animada = this.animar && ultimo !== null && celda.indice === ultimo.hasta;
        const cx = celda.x + CENTRO;
        const cy = celda.y + CENTRO;
        const dx = animada && origen ? origen.x + CENTRO - cx : 0;
        const dy = animada && origen ? origen.y + CENTRO - cy : 0;
        piezas.push({
          indice: celda.indice,
          clave: animada ? `pieza-${celda.indice}-${this.estado.historial.length}` : `pieza-${celda.indice}`,
          cx,
          cy,
          pieza: celda.pieza,
          animada,
          etiqueta: textoPiezaConBando(celda.pieza),
          estiloAnimacion: animada ? { "--pieza-dx": `${dx}px`, "--pieza-dy": `${dy}px` } : undefined,
        });
      }
      return piezas;
    },
    coordenadasArchivo(): { texto: string; x: number }[] {
      return Array.from({ length: 6 }, (_, visual) => {
        const columna = this.orientacion === "blancas" ? visual : 5 - visual;
        return { texto: ARCHIVOS[columna] ?? "a", x: MARGEN + visual * CELDA + CENTRO };
      });
    },
    coordenadasRango(): { texto: string; y: number }[] {
      return Array.from({ length: 6 }, (_, visual) => {
        const fila = this.orientacion === "blancas" ? 5 - visual : visual;
        return { texto: String(fila + 1), y: MARGEN + visual * CELDA + CENTRO };
      });
    },
    opcionesPromocion(): OpcionPromocion[] {
      const pendiente = this.promocionPendiente;
      if (pendiente === null) return [];
      return pendiente.opciones.map((opcion) => {
        const pieza: Pieza = { tipo: opcion, bando: this.estado.turno };
        const nombre = textoPieza(pieza);
        return {
          pieza: opcion,
          nombre,
          etiqueta: t("juego.promocionA", { pieza: nombre }),
        };
      });
    },
    anuncio(): string {
      if (this.promocionPendiente !== null) return t("anuncio.promocion");
      if (this.seleccion === null) return "";
      const destinos = [
        ...new Set(this.movimientosDesdeSeleccion.map((movimiento) => nombreCasilla(movimiento.hasta))),
      ];
      if (destinos.length === 0) return t("anuncio.sinMovimientos");
      return t("anuncio.seleccion", {
        casilla: nombreCasilla(this.seleccion),
        casillas: destinos.join(", "),
      });
    },
  },
  watch: {
    estado: {
      deep: true,
      handler(): void {
        this.seleccion = null;
        this.promocionPendiente = null;
      },
    },
  },
  methods: {
    imagenPieza,
    t,
    activarCasilla(casilla: number): void {
      if (!this.interactivo) return;
      const pieza = this.estado.tablero[casilla] ?? null;
      const propia = pieza !== null && pieza.bando === this.estado.turno;
      if (this.seleccion !== null) {
        const movimientos = this.legales.filter(
          (movimiento) => movimiento.desde === this.seleccion && movimiento.hasta === casilla,
        );
        if (movimientos.length > 0) {
          this.ejecutarDestino(casilla, movimientos);
          return;
        }
        if (propia) {
          this.seleccion = casilla;
          return;
        }
        this.seleccion = null;
        return;
      }
      this.seleccion = propia ? casilla : null;
    },
    ejecutarDestino(casilla: number, movimientos: readonly Movimiento[]): void {
      const desde = this.seleccion;
      if (desde === null) return;
      const opciones: PiezaPromocion[] = [];
      for (const movimiento of movimientos) {
        if (movimiento.promocion !== null && !opciones.includes(movimiento.promocion)) {
          opciones.push(movimiento.promocion);
        }
      }
      if (opciones.length > 0) {
        this.promocionPendiente = { desde, hasta: casilla, opciones };
        void this.$nextTick().then(() => this.enfocarDialogo());
        return;
      }
      const movimiento = movimientos.find((candidato) => candidato.promocion === null);
      if (movimiento === undefined) return;
      this.seleccion = null;
      this.$emit("mover", movimiento);
    },
    elegirPromocion(promocion: PiezaPromocion): void {
      const pendiente = this.promocionPendiente;
      if (pendiente === null) return;
      this.promocionPendiente = null;
      this.seleccion = null;
      this.$emit("mover", {
        desde: pendiente.desde,
        hasta: pendiente.hasta,
        promocion,
      } satisfies Movimiento);
      void this.$nextTick().then(() => this.enfocarCasilla(pendiente.hasta));
    },
    cancelarPromocion(): void {
      const pendiente = this.promocionPendiente;
      if (pendiente === null) return;
      this.promocionPendiente = null;
      void this.$nextTick().then(() => this.enfocarCasilla(pendiente.desde));
    },
    alPulsarDialogo(evento: KeyboardEvent): void {
      if (evento.key === "Escape") {
        evento.preventDefault();
        evento.stopPropagation();
        this.cancelarPromocion();
        return;
      }
      if (evento.key !== "Tab") return;
      const dialogo = this.$refs.dialogo as unknown as HTMLElement | null | undefined;
      if (!dialogo) return;
      const enfocables = Array.from(dialogo.querySelectorAll<HTMLElement>("button:not([disabled])"));
      if (enfocables.length === 0) {
        evento.preventDefault();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const activo = document.activeElement;
      if (evento.shiftKey) {
        if (activo === primero || !dialogo.contains(activo)) {
          evento.preventDefault();
          ultimo?.focus();
        }
      } else if (activo === ultimo) {
        evento.preventDefault();
        primero?.focus();
      }
    },
    alPulsarTecla(evento: KeyboardEvent, celda: CeldaVista): void {
      if (!this.interactivo) return;
      const tecla = evento.key;
      if (tecla === "Escape") {
        evento.preventDefault();
        this.seleccion = null;
        return;
      }
      if (tecla === "Enter" || tecla === " " || tecla === "Spacebar") {
        evento.preventDefault();
        this.activarCasilla(celda.indice);
        return;
      }
      const pasos: Readonly<Record<string, readonly [number, number]>> = {
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
      };
      const paso = pasos[tecla];
      if (paso === undefined) return;
      evento.preventDefault();
      const fila = Math.floor(celda.visual / 6);
      const columna = celda.visual % 6;
      const nuevaFila = (fila + (paso[0] ?? 0) + 6) % 6;
      const nuevaColumna = (columna + (paso[1] ?? 0) + 6) % 6;
      const nuevoVisual = nuevaFila * 6 + nuevaColumna;
      this.enfocarVisual(nuevoVisual);
    },
    enfocarVisual(visual: number): void {
      const raiz = this.$el as unknown as HTMLElement | null;
      if (!raiz) return;
      const boton = raiz.querySelector<HTMLButtonElement>(`button.boton-casilla[data-visual="${visual}"]`);
      if (boton && !boton.disabled) boton.focus();
    },
    enfocarCasilla(indice: number): void {
      const raiz = this.$el as unknown as HTMLElement | null;
      if (!raiz) return;
      const boton = raiz.querySelector<HTMLButtonElement>(`button.boton-casilla[data-indice="${indice}"]`);
      if (boton && !boton.disabled) boton.focus();
    },
    enfocarDialogo(): void {
      const dialogo = this.$refs.dialogo as unknown as HTMLElement | null | undefined;
      const primero = dialogo?.querySelector<HTMLButtonElement>("button:not([disabled])");
      primero?.focus();
    },
  },
});
</script>

<template>
  <div class="tablero" :class="{ compacto, 'solo-lectura': soloLectura }">
    <div class="marco">
      <svg
        class="tablero-svg"
        viewBox="0 0 600 600"
        role="img"
        :aria-labelledby="`${idTitulo} ${idDescripcion}`"
        focusable="false"
      >
        <title :id="idTitulo">{{ t("tablero.etiqueta") }}</title>
        <desc :id="idDescripcion">{{ descripcion }}</desc>
        <defs>
          <linearGradient :id="idGradienteMarco" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" class="parada-marco-alta" />
            <stop offset="50%" class="parada-marco-media" />
            <stop offset="100%" class="parada-marco-baja" />
          </linearGradient>
          <radialGradient :id="idBrilloTablero" cx="50%" cy="38%" r="72%">
            <stop offset="0%" class="parada-brillo-alta" />
            <stop offset="100%" class="parada-brillo-baja" />
          </radialGradient>
          <pattern
            v-for="patron in patrones"
            :id="patron.id"
            :key="patron.id"
            width="90"
            height="90"
            patternUnits="userSpaceOnUse"
            :patternTransform="patron.transform"
          >
            <image
              :href="patron.href"
              :x="patron.x"
              :y="patron.y"
              :width="patron.tam"
              :height="patron.tam"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            />
          </pattern>
        </defs>

        <g aria-hidden="true">
          <rect
            class="marco-exterior"
            x="1"
            y="1"
            width="598"
            height="598"
            rx="18"
            :fill="`url(#${idGradienteMarco})`"
          />
          <rect class="marco-filete" x="9" y="9" width="582" height="582" rx="13" />
          <rect class="marco-filete-interior" x="23" y="23" width="554" height="554" rx="6" />
          <g class="marco-ornamentos">
            <path d="M14 28 V14 H28" />
            <path d="M17.5 24.5 V17.5 H24.5 V22 H20 V19.5 H22" />
            <path d="M586 28 V14 H572" />
            <path d="M582.5 24.5 V17.5 H575.5 V22 H580 V19.5 H578" />
            <path d="M586 572 V586 H572" />
            <path d="M582.5 575.5 V582.5 H575.5 V578 H580 V580.5 H578" />
            <path d="M14 572 V586 H28" />
            <path d="M17.5 575.5 V582.5 H24.5 V578 H20 V580.5 H22" />
          </g>
        </g>

        <g class="casillas" aria-hidden="true">
          <rect
            v-for="celda in celdas"
            :key="`casilla-${celda.indice}`"
            class="casilla-svg"
            :class="{
              'casilla-clara': celda.clara,
              'casilla-oscura': !celda.clara,
              'casilla-seleccionada': celda.seleccionada,
              'casilla-legal': celda.esLegal,
              'casilla-captura': celda.esCaptura,
              'casilla-ultima': celda.esUltima,
              'casilla-jaque': celda.esJaque,
            }"
            :x="celda.x"
            :y="celda.y"
            width="90"
            height="90"
            :fill="`url(#${celda.patron})`"
            :data-casilla="celda.casilla"
            :data-indice="celda.indice"
          />
        </g>

        <rect
          class="tablero-luz"
          x="30"
          y="30"
          width="540"
          height="540"
          rx="4"
          :fill="`url(#${idBrilloTablero})`"
          pointer-events="none"
          aria-hidden="true"
        />

        <g class="marcas" aria-hidden="true">
          <template v-for="celda in celdas" :key="`marca-${celda.indice}`">
            <rect
              v-if="celda.esUltima"
              class="marca-ultima"
              :x="celda.x + 4.5"
              :y="celda.y + 4.5"
              width="81"
              height="81"
              rx="4"
            />
            <rect
              v-if="celda.seleccionada"
              class="marca-seleccion"
              :x="celda.x + 3.4"
              :y="celda.y + 3.4"
              width="83.2"
              height="83.2"
              rx="4"
            />
            <circle v-if="celda.esJaque" class="marca-jaque" :cx="celda.x + 45" :cy="celda.y + 45" r="37" />
            <circle
              v-if="celda.esLegal && !celda.esCaptura"
              class="marca-legal"
              :cx="celda.x + 45"
              :cy="celda.y + 45"
              r="10"
            />
            <g v-if="celda.esCaptura" class="marca-captura">
              <circle :cx="celda.x + 45" :cy="celda.y + 45" r="33" />
              <circle class="marca-captura-exterior" :cx="celda.x + 45" :cy="celda.y + 45" r="39" />
            </g>
          </template>
        </g>

        <g class="piezas">
          <g
            v-for="pieza in piezas"
            :key="pieza.clave"
            class="pieza"
            :class="[
              `pieza-${pieza.pieza.bando}`,
              `pieza-${pieza.pieza.tipo}`,
              { 'pieza-animada': pieza.animada },
            ]"
            :style="pieza.estiloAnimacion"
            :transform="`translate(${pieza.cx}, ${pieza.cy})`"
            :data-pieza="pieza.pieza.tipo"
            :data-bando="pieza.pieza.bando"
            :aria-label="pieza.etiqueta"
          >
            <title>{{ pieza.etiqueta }}</title>
            <g class="pieza-forma">
              <image
                class="pieza-imagen"
                :href="imagenPieza(pieza.pieza.bando, pieza.pieza.tipo)"
                x="-30"
                y="-42"
                width="60"
                height="84"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
              />
            </g>
          </g>
        </g>

        <g class="coordenadas" aria-hidden="true">
          <text
            v-for="archivo in coordenadasArchivo"
            :key="`archivo-${archivo.texto}-${archivo.x}`"
            class="coordenada coordenada-archivo"
            :x="archivo.x"
            y="584"
            text-anchor="middle"
            dominant-baseline="central"
          >
            {{ archivo.texto }}
          </text>
          <text
            v-for="rango in coordenadasRango"
            :key="`rango-${rango.texto}-${rango.y}`"
            class="coordenada coordenada-rango"
            x="16"
            :y="rango.y"
            text-anchor="middle"
            dominant-baseline="central"
          >
            {{ rango.texto }}
          </text>
        </g>
      </svg>

      <div v-if="!soloLectura" class="cuadricula">
        <button
          v-for="celda in celdas"
          :key="`boton-${celda.indice}`"
          type="button"
          class="boton-casilla"
          :class="{
            'boton-seleccionado': celda.seleccionada,
            'boton-legal': celda.esLegal,
            'boton-captura': celda.esCaptura,
            'boton-ultima': celda.esUltima,
            'boton-jaque': celda.esJaque,
          }"
          :disabled="!interactivo"
          :aria-label="celda.etiqueta"
          :data-casilla="celda.casilla"
          :data-indice="celda.indice"
          :data-visual="celda.visual"
          @click="activarCasilla(celda.indice)"
          @keydown="alPulsarTecla($event, celda)"
        />
      </div>
    </div>

    <div v-if="anuncio" class="sr-only" aria-live="polite">{{ anuncio }}</div>

    <div v-if="promocionPendiente" class="overlay-promocion">
      <div
        ref="dialogo"
        class="dialogo-promocion"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="idTituloPromocion"
        :aria-describedby="idDescripcionPromocion"
        @keydown="alPulsarDialogo"
      >
        <h2 :id="idTituloPromocion" class="dialogo-titulo">{{ t("juego.promocion") }}</h2>
        <p :id="idDescripcionPromocion" class="dialogo-texto">{{ t("juego.promocionElige") }}</p>
        <div class="opciones-promocion">
          <button
            v-for="opcion in opcionesPromocion"
            :key="opcion.pieza"
            type="button"
            class="opcion-promocion"
            :aria-label="opcion.etiqueta"
            :data-promocion="opcion.pieza"
            @click="elegirPromocion(opcion.pieza)"
          >
            <img
              class="opcion-promocion-imagen"
              :src="imagenPieza(estado.turno, opcion.pieza)"
              alt=""
              aria-hidden="true"
              width="54"
              height="76"
            >
            <span class="opcion-nombre">{{ opcion.nombre }}</span>
          </button>
        </div>
        <button type="button" class="boton-cancelar" @click="cancelarPromocion">
          {{ t("juego.promocionCancelar") }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tablero {
  position: relative;
  width: 100%;
  max-width: 600px;
  margin-inline: auto;
  aspect-ratio: 1 / 1;
  user-select: none;
}
.tablero.compacto {
  max-width: 380px;
}
.marco {
  position: relative;
  width: 100%;
  height: 100%;
}
.tablero-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.parada-marco-alta {
  stop-color: var(--jv-lacquer);
}
.parada-marco-media {
  stop-color: var(--jv-board-frame);
}
.parada-marco-baja {
  stop-color: var(--jv-lacquer);
}
.parada-brillo-alta {
  stop-color: var(--jv-gold-bright, var(--jv-gold));
  stop-opacity: 0.18;
}
.parada-brillo-baja {
  stop-color: var(--jv-gold-bright, var(--jv-gold));
  stop-opacity: 0;
}
.marco-exterior {
  stroke: var(--jv-gold);
  stroke-width: 3;
}
.marco-filete {
  fill: none;
  stroke: var(--jv-board-border);
  stroke-width: 2;
}
.marco-filete-interior {
  fill: none;
  stroke: var(--jv-gold);
  stroke-width: 1.5;
  opacity: 0.8;
}
.marco-ornamentos {
  fill: none;
  stroke: var(--jv-gold);
  stroke-width: 1.45;
  stroke-linecap: square;
  stroke-linejoin: miter;
  opacity: 0.8;
  filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.55));
}
.marco-ornamentos path:nth-child(3n) {
  opacity: 0.7;
}
.tablero-luz {
  pointer-events: none;
  mix-blend-mode: soft-light;
  opacity: 0.72;
}
.casilla-svg {
  stroke: color-mix(in srgb, var(--jv-board-frame) 72%, var(--jv-gold));
  stroke-width: 0.85;
  stroke-opacity: 0.72;
}
.marca-ultima {
  fill: color-mix(in srgb, var(--jv-board-last) 16%, transparent);
  stroke: var(--jv-board-last);
  stroke-width: 2.6;
  stroke-dasharray: 7 4;
}
.marca-seleccion {
  fill: color-mix(in srgb, var(--jv-board-select) 20%, transparent);
  stroke: var(--jv-board-select);
  stroke-width: 4.5;
  filter: drop-shadow(0 0 5px color-mix(in srgb, var(--jv-board-select) 65%, transparent));
}
.marca-jaque {
  fill: color-mix(in srgb, var(--jv-board-check) 18%, transparent);
  stroke: var(--jv-board-check);
  stroke-width: 4.2;
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--jv-board-check) 75%, transparent));
}
.marca-legal {
  fill: var(--jv-board-legal);
  stroke: var(--jv-board-coord);
  stroke-width: 2.2;
  filter: drop-shadow(0 1px 1.5px color-mix(in srgb, var(--jv-board-frame) 70%, transparent));
}
.marca-captura circle {
  fill: color-mix(in srgb, var(--jv-board-capture) 16%, transparent);
  stroke: var(--jv-board-capture);
  stroke-width: 4;
  filter: drop-shadow(0 0 4px color-mix(in srgb, var(--jv-board-capture) 55%, transparent));
}
.marca-captura .marca-captura-exterior {
  fill: none;
  stroke-width: 1.8;
  stroke-dasharray: 4 4;
  opacity: 0.9;
  filter: none;
}
.pieza {
  pointer-events: none;
}
.pieza-forma {
  filter: drop-shadow(0 2.4px 1.8px rgba(0, 0, 0, 0.52));
}
.pieza-imagen {
  display: block;
}
.pieza-animada .pieza-forma {
  transform-box: fill-box;
  transform-origin: center;
  animation: pieza-llegada var(--jv-dur-pieza) var(--jv-curva) both;
}
@keyframes pieza-llegada {
  from {
    opacity: 0.85;
    transform: translate(var(--pieza-dx, 0px), var(--pieza-dy, 0px)) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translate(0px, 0px) scale(1);
  }
}
.coordenada {
  fill: var(--jv-board-coord);
  font-family: var(--jv-font-mono);
  font-size: 14px;
  font-weight: 700;
}
.compacto .coordenada {
  font-size: 13px;
}
.cuadricula {
  position: absolute;
  inset: 5%;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-template-rows: repeat(6, 1fr);
}
.boton-casilla {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--jv-radius-s);
  background: transparent;
  cursor: pointer;
}
.boton-casilla:disabled {
  cursor: default;
}
.boton-casilla:focus-visible {
  position: relative;
  z-index: 1;
  outline: 3px solid var(--jv-focus);
  outline-offset: -3px;
}
.boton-casilla:hover:not(:disabled) {
  background: color-mix(in srgb, var(--jv-gold) 12%, transparent);
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.overlay-promocion {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: grid;
  place-items: center;
  padding: 1rem;
  border-radius: var(--jv-radius-l);
  background: var(--jv-overlay);
}
.dialogo-promocion {
  width: min(100%, 320px);
  padding: 1.25rem;
  border: 1px solid var(--jv-gold);
  border-radius: var(--jv-radius-l);
  background: var(--jv-surface);
  box-shadow: var(--jv-shadow);
  color: var(--jv-text);
  text-align: center;
}
.dialogo-titulo {
  margin: 0 0 0.35rem;
  background-image: var(--jv-title-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-gold);
  font-family: var(--jv-font-display);
  font-size: 0.95rem;
  line-height: var(--jv-leading-display);
  -webkit-text-fill-color: transparent;
}
.dialogo-texto {
  margin: 0 0 1rem;
  color: var(--jv-text-soft);
  font-size: 0.95rem;
}
.opciones-promocion {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}
.opcion-promocion,
.boton-cancelar {
  min-height: 44px;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--jv-border-strong);
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface-2);
  color: var(--jv-text);
  font-family: var(--jv-font);
  font-weight: 700;
  cursor: pointer;
}
.boton-cancelar {
  width: 100%;
  background: transparent;
  color: var(--jv-text-soft);
}
.opcion-promocion:hover,
.boton-cancelar:hover {
  border-color: var(--jv-gold);
  background: var(--jv-surface-3);
}
.opcion-promocion:focus-visible,
.boton-cancelar:focus-visible {
  outline: 3px solid var(--jv-focus);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .pieza-animada .pieza-forma {
    animation: none;
  }
}
</style>
