<script lang="ts">
/**
 * Tablero de muestra con reproducción automática de un guion preprogramado de
 * jugadas legales. Solo anima cuando es visible y nunca con movimiento reducido.
 */
import { defineComponent, type PropType } from "vue";
import type { Bando, EstadoPartida, Movimiento, VarianteId } from "../../motor/index.ts";
import { crearDemostracion, type Demostracion, RITMOS_DEMO, type RitmoDemo } from "../demo-tablero.ts";
import TableroAjedrez from "../juego/TableroAjedrez.vue";
import { prefiereMovimientoReducido } from "../revelar.ts";

export default defineComponent({
  name: "TableroDemo",
  components: { TableroAjedrez },
  props: {
    variante: { type: String as PropType<VarianteId>, required: true },
    orientacion: { type: String as PropType<Bando>, default: "blancas" },
    ritmo: { type: Object as PropType<RitmoDemo | null>, default: null },
  },
  data() {
    return {
      indice: 0,
      activo: false,
      desfaseInicial: true,
      temporizador: null as number | null,
      observador: null as IntersectionObserver | null,
    };
  },
  computed: {
    demostracion(): Demostracion {
      return crearDemostracion(this.variante);
    },
    ritmoEfectivo(): RitmoDemo {
      return this.ritmo ?? RITMOS_DEMO[this.variante];
    },
    estadoActual(): EstadoPartida {
      const inicial = this.demostracion.estados[0];
      if (inicial === undefined) throw new Error("Demostración sin estado inicial");
      return this.demostracion.estados[this.indice] ?? inicial;
    },
    movimientoActual(): Movimiento | null {
      return this.demostracion.movimientos[this.indice] ?? null;
    },
  },
  watch: {
    variante() {
      this.indice = 0;
      this.desfaseInicial = true;
      if (this.activo) {
        this.pausar();
        this.reanudar();
      }
    },
  },
  mounted() {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
    if (prefiereMovimientoReducido()) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          this.reanudar();
        } else {
          this.activo = false;
          this.pausar();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px 40px 0px" },
    );
    observador.observe(this.$el as Element);
    this.observador = observador;
    document.addEventListener("visibilitychange", this.alCambiarVisibilidad);
  },
  beforeUnmount() {
    this.pausar();
    this.observador?.disconnect();
    this.observador = null;
    document.removeEventListener("visibilitychange", this.alCambiarVisibilidad);
  },
  methods: {
    alCambiarVisibilidad(): void {
      if (document.hidden) this.pausar();
      else if (this.activo) this.reanudar();
    },
    reanudar(): void {
      this.activo = true;
      if (this.temporizador !== null || document.hidden) return;
      const total = this.demostracion.estados.length;
      if (this.indice >= total - 1) {
        this.programar(this.ritmoEfectivo.pausaMs);
        return;
      }
      const espera =
        this.ritmoEfectivo.intervaloMs + (this.desfaseInicial ? this.ritmoEfectivo.desfaseMs : 0);
      this.desfaseInicial = false;
      this.programar(espera);
    },
    pausar(): void {
      if (this.temporizador !== null) {
        window.clearTimeout(this.temporizador);
        this.temporizador = null;
      }
    },
    programar(ms: number): void {
      this.pausar();
      this.temporizador = window.setTimeout(() => {
        this.temporizador = null;
        this.avanzar();
      }, ms);
    },
    avanzar(): void {
      if (prefiereMovimientoReducido()) return;
      const total = this.demostracion.estados.length;
      if (this.indice < total - 1) {
        this.indice += 1;
        if (this.activo) {
          this.programar(
            this.indice >= total - 1 ? this.ritmoEfectivo.pausaMs : this.ritmoEfectivo.intervaloMs,
          );
        }
      } else {
        this.indice = 0;
        if (this.activo) this.programar(this.ritmoEfectivo.intervaloMs);
      }
    },
  },
});
</script>

<template>
  <TableroAjedrez
    :estado="estadoActual"
    :ultimo-movimiento="movimientoActual"
    :orientacion="orientacion"
    :animar="movimientoActual !== null"
    solo-lectura
    compacto
  />
</template>
