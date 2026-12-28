import type { Directive } from "vue";

const limpiezas = new WeakMap<HTMLElement, () => void>();

export function duracionTransicionVista(
  destino: string,
  origen: string | null,
  reducido: boolean,
): { enter: number; leave: number } {
  if (reducido || destino === "juego" || origen === "juego") return { enter: 0, leave: 0 };
  return { enter: 340, leave: 170 };
}

export function prefiereMovimientoReducido(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export const vRevelar: Directive<HTMLElement> = {
  beforeMount(el, binding) {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
    if (prefiereMovimientoReducido()) return;
    el.classList.add("jv-revelar");
    if (binding.modifiers.grupo) el.classList.add("jv-revelar-grupo");
  },
  mounted(el) {
    if (!el.classList.contains("jv-revelar")) return;

    if (el.classList.contains("jv-revelar-grupo")) {
      const hijos = Array.from(el.children);
      for (const [indice, hijo] of hijos.entries()) {
        const estilo = (hijo as HTMLElement | SVGElement).style;
        if (!estilo) continue;
        estilo.setProperty("--i", String(Math.min(indice, 8)));
      }
    }

    let visible = false;
    const observer = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) mostrar(true);
      },
      { threshold: 0.15, rootMargin: "0px 0px 40px 0px" },
    );

    function alEnfocar(): void {
      mostrar(false);
    }

    function mostrar(animar: boolean): void {
      if (visible) return;
      visible = true;
      observer.disconnect();
      el.removeEventListener("focusin", alEnfocar);
      if (animar) el.classList.add("jv-revelar-visible");
      else el.classList.remove("jv-revelar", "jv-revelar-grupo");
    }

    const limpiar = (): void => {
      observer.disconnect();
      el.removeEventListener("focusin", alEnfocar);
    };

    el.addEventListener("focusin", alEnfocar);
    observer.observe(el);
    limpiezas.set(el, limpiar);
  },
  beforeUnmount(el) {
    const limpiar = limpiezas.get(el);
    if (!limpiar) return;
    limpiar();
    limpiezas.delete(el);
  },
};
