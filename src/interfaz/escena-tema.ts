/**
 * Transición de escenas día/noche por fundido cruzado de opacidad. Mientras la
 * imagen de destino se decodifica, las variables de escena conservan la imagen
 * anterior disponible (también en vistas montadas tarde); al terminar, las
 * capas salientes solo atenúan opacidad y heredan el encuadre del contenedor.
 */
import type { Apariencia } from "../persistencia/index.ts";
import { rutaPublica } from "./arte.ts";
import { prefiereMovimientoReducido } from "./revelar.ts";

export type TemaEscena = "light" | "dark";
export type ClaveEscena = "portada" | "biblioteca" | "honores" | "duelo";

export const IMAGENES_ESCENA: Readonly<Record<ClaveEscena, Readonly<Record<TemaEscena, string>>>> = {
  portada: {
    light: rutaPublica("/art/jade-vi/escenas/portada-v3-dia.webp"),
    dark: rutaPublica("/art/jade-vi/escenas/portada-v3-noche.webp"),
  },
  biblioteca: {
    light: rutaPublica("/art/jade-vi/escenas/biblioteca-imperial-dia.webp"),
    dark: rutaPublica("/art/jade-vi/escenas/biblioteca-imperial-noche.webp"),
  },
  honores: {
    light: rutaPublica("/art/jade-vi/escenas/sala-honores-dia.webp"),
    dark: rutaPublica("/art/jade-vi/escenas/sala-honores-noche.webp"),
  },
  duelo: {
    light: rutaPublica("/art/jade-vi/escenas/camara-estrategia-dia.webp"),
    dark: rutaPublica("/art/jade-vi/escenas/camara-estrategia-noche.webp"),
  },
};

const CLAVES_ESCENA: readonly ClaveEscena[] = ["portada", "biblioteca", "honores", "duelo"];

const VARIABLES_ESCENA: Readonly<Record<ClaveEscena, string>> = {
  portada: "--jv-escena-portada",
  biblioteca: "--jv-escena-biblioteca",
  honores: "--jv-escena-honores",
  duelo: "--jv-escena-duelo",
};

const CLASE_ESCENA: Readonly<Record<string, ClaveEscena>> = {
  "hero-escena": "portada",
  "inicio-biblioteca-escena": "biblioteca",
  "vista-configuracion-escena": "honores",
  "vista-juego-escena": "duelo",
  "academia-escena": "biblioteca",
  "vista-progreso-escena": "honores",
};

const SELECTOR_ESCENA = Object.keys(CLASE_ESCENA)
  .map((clase) => `.${clase}`)
  .join(", ");
const CLASE_CAPA = "escena-tema-capa";
const CLASE_CAPA_SALIENDO = "escena-tema-capa-saliendo";
export const DURACION_ESCENA_MS = 600;

export function temaEfectivo(apariencia: Apariencia, claroSistema: boolean): TemaEscena {
  if (apariencia === "light") return "light";
  if (apariencia === "dark") return "dark";
  return claroSistema ? "light" : "dark";
}

export function prefiereTemaClaro(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: light)").matches === true
  );
}

export function observarTemaSistema(alCambiar: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => undefined;
  }
  const media = window.matchMedia("(prefers-color-scheme: light)");
  if (typeof media.addEventListener !== "function") return () => undefined;
  const manejador = (): void => alCambiar();
  media.addEventListener("change", manejador);
  return () => media.removeEventListener("change", manejador);
}

export function cargarImagenDecodificada(url: string): Promise<void> {
  const imagen = new Image();
  if (typeof imagen.decode === "function") {
    imagen.src = url;
    return imagen.decode().then(() => undefined);
  }
  return new Promise((resolver, rechazar) => {
    imagen.addEventListener("load", () => resolver(), { once: true });
    imagen.addEventListener("error", () => rechazar(new Error(`No se pudo cargar la escena ${url}`)), {
      once: true,
    });
    imagen.src = url;
  });
}

export interface OpcionesGestorEscenas {
  readonly temaInicial: TemaEscena;
  readonly cargarImagen?: (url: string) => Promise<void>;
  readonly movimientoReducido?: () => boolean;
  readonly duracionMs?: number;
  readonly documento?: Document;
}

export interface GestorEscenas {
  readonly temaVisible: TemaEscena;
  cambiarTema(tema: TemaEscena, aplicar: () => void): void;
  disponer(): void;
}

class GestorEscenasTema implements GestorEscenas {
  private temaBase: TemaEscena;
  private estado: "reposo" | "cargando" | "fundiendo" = "reposo";
  private objetivo: TemaEscena | null = null;
  private generacion = 0;
  private temporizador: ReturnType<typeof setTimeout> | null = null;
  private destruido = false;
  private readonly capas = new Set<HTMLElement>();
  private readonly cargas = new Map<string, Promise<void>>();
  private readonly overridesPrevios = new Map<string, { valor: string; prioridad: string }>();
  private readonly cargar: (url: string) => Promise<void>;
  private readonly reducido: () => boolean;
  private readonly duracionMs: number;
  private readonly doc: Document | undefined;

  constructor(opciones: OpcionesGestorEscenas) {
    this.temaBase = opciones.temaInicial;
    this.cargar = opciones.cargarImagen ?? cargarImagenDecodificada;
    this.reducido = opciones.movimientoReducido ?? prefiereMovimientoReducido;
    this.duracionMs = opciones.duracionMs ?? DURACION_ESCENA_MS;
    this.doc = opciones.documento ?? (typeof document === "undefined" ? undefined : document);
  }

  get temaVisible(): TemaEscena {
    return this.temaBase;
  }

  cambiarTema(tema: TemaEscena, aplicar: () => void): void {
    if (this.destruido) {
      aplicar();
      return;
    }
    if (this.estado === "fundiendo") {
      if (tema === this.temaBase) {
        aplicar();
        this.limpiarOverrides();
        return;
      }
      this.revertirFundido(tema, aplicar);
      return;
    }
    if (tema === this.temaBase) {
      this.generacion += 1;
      this.cancelarTemporizador();
      this.estado = "reposo";
      this.objetivo = null;
      this.eliminarCapas();
      aplicar();
      this.limpiarOverrides();
      return;
    }
    if (this.estado === "cargando" && this.objetivo === tema) {
      aplicar();
      return;
    }
    this.iniciarCarga(tema, aplicar);
  }

  disponer(): void {
    this.destruido = true;
    this.generacion += 1;
    this.cancelarTemporizador();
    this.eliminarCapas();
    this.limpiarOverrides();
  }

  private iniciarCarga(tema: TemaEscena, aplicar: () => void): void {
    this.generacion += 1;
    const generacion = this.generacion;
    this.cancelarTemporizador();
    this.eliminarCapas();
    this.activarOverrides(this.temaBase);
    this.estado = "cargando";
    this.objetivo = tema;
    aplicar();
    const urls = CLAVES_ESCENA.map((clave) => IMAGENES_ESCENA[clave][tema]);
    Promise.all(urls.map((url) => this.cargarUna(url)))
      .then(() => {
        if (generacion !== this.generacion || this.destruido) return;
        if (this.estado !== "cargando" || this.objetivo !== tema) return;
        this.completarCarga(tema);
      })
      .catch(() => {
        if (generacion !== this.generacion || this.destruido) return;
        if (this.estado !== "cargando" || this.objetivo !== tema) return;
        this.estado = "reposo";
        this.objetivo = null;
      });
  }

  private completarCarga(tema: TemaEscena): void {
    const generacion = this.generacion;
    const baseAnterior = this.temaBase;
    if (this.reducido() || this.duracionMs <= 0) {
      this.limpiarOverrides();
      this.temaBase = tema;
      this.estado = "reposo";
      this.objetivo = null;
      return;
    }
    for (const escena of this.escenasMontadas()) {
      const clave = this.claveDe(escena);
      if (!clave) continue;
      this.crearCapa(escena, IMAGENES_ESCENA[clave][baseAnterior], 1);
    }
    this.limpiarOverrides();
    this.temaBase = tema;
    this.objetivo = tema;
    if (this.capas.size === 0) {
      this.estado = "reposo";
      this.objetivo = null;
      return;
    }
    this.estado = "fundiendo";
    this.animarCapas(generacion);
  }

  private revertirFundido(tema: TemaEscena, aplicar: () => void): void {
    const baseAnterior = this.temaBase;
    this.generacion += 1;
    const generacion = this.generacion;
    this.cancelarTemporizador();
    const lecturas: { escena: HTMLElement; clave: ClaveEscena; opacidad: number }[] = [];
    for (const escena of this.escenasMontadas()) {
      const clave = this.claveDe(escena);
      if (!clave) continue;
      const capa = this.capaDe(escena);
      const opacidad = capa ? this.opacidadDe(capa) : 0;
      lecturas.push({ escena, clave, opacidad: Math.min(1, Math.max(0, opacidad)) });
    }
    this.eliminarCapas();
    aplicar();
    this.limpiarOverrides();
    this.temaBase = tema;
    this.objetivo = tema;
    if (this.reducido() || this.duracionMs <= 0) {
      this.estado = "reposo";
      this.objetivo = null;
      return;
    }
    for (const lectura of lecturas) {
      const restante = 1 - lectura.opacidad;
      if (restante <= 0.001) continue;
      this.crearCapa(lectura.escena, IMAGENES_ESCENA[lectura.clave][baseAnterior], restante);
    }
    if (this.capas.size === 0) {
      this.estado = "reposo";
      this.objetivo = null;
      return;
    }
    this.estado = "fundiendo";
    this.animarCapas(generacion);
  }

  private animarCapas(generacion: number): void {
    for (const capa of this.capas) void capa.getBoundingClientRect();
    for (const capa of this.capas) {
      capa.classList.add(CLASE_CAPA_SALIENDO);
      capa.style.opacity = "0";
    }
    this.temporizador = setTimeout(() => {
      this.temporizador = null;
      if (generacion !== this.generacion || this.destruido) return;
      this.eliminarCapas();
      this.estado = "reposo";
      this.objetivo = null;
    }, this.duracionMs);
  }

  private activarOverrides(tema: TemaEscena): void {
    const root = this.doc?.documentElement;
    if (!root) return;
    for (const clave of CLAVES_ESCENA) {
      const propiedad = VARIABLES_ESCENA[clave];
      if (!this.overridesPrevios.has(propiedad)) {
        this.overridesPrevios.set(propiedad, {
          valor: root.style.getPropertyValue(propiedad),
          prioridad: root.style.getPropertyPriority(propiedad),
        });
      }
      root.style.setProperty(propiedad, `url("${IMAGENES_ESCENA[clave][tema]}")`);
    }
  }

  private limpiarOverrides(): void {
    if (this.overridesPrevios.size === 0) return;
    const root = this.doc?.documentElement;
    if (root) {
      for (const [propiedad, previo] of this.overridesPrevios) {
        if (previo.valor) root.style.setProperty(propiedad, previo.valor, previo.prioridad);
        else root.style.removeProperty(propiedad);
      }
    }
    this.overridesPrevios.clear();
  }

  private cargarUna(url: string): Promise<void> {
    const existente = this.cargas.get(url);
    if (existente) return existente;
    const promesa = this.cargar(url).catch((error: unknown) => {
      this.cargas.delete(url);
      throw error;
    });
    this.cargas.set(url, promesa);
    return promesa;
  }

  private cancelarTemporizador(): void {
    if (this.temporizador === null) return;
    clearTimeout(this.temporizador);
    this.temporizador = null;
  }

  private eliminarCapas(): void {
    for (const capa of this.capas) capa.remove();
    this.capas.clear();
  }

  private escenasMontadas(): HTMLElement[] {
    if (!this.doc) return [];
    return Array.from(this.doc.querySelectorAll<HTMLElement>(SELECTOR_ESCENA));
  }

  private claveDe(escena: HTMLElement): ClaveEscena | null {
    for (const [clase, clave] of Object.entries(CLASE_ESCENA)) {
      if (escena.classList.contains(clase)) return clave;
    }
    return null;
  }

  private capaDe(escena: HTMLElement): HTMLElement | null {
    for (const hijo of Array.from(escena.children)) {
      if (hijo instanceof HTMLElement && hijo.classList.contains(CLASE_CAPA)) return hijo;
    }
    return null;
  }

  private opacidadDe(capa: HTMLElement): number {
    const vista = this.doc?.defaultView ?? (typeof window !== "undefined" ? window : null);
    if (!vista || typeof vista.getComputedStyle !== "function") return 1;
    const valor = Number.parseFloat(vista.getComputedStyle(capa).opacity);
    return Number.isFinite(valor) ? valor : 1;
  }

  private crearCapa(escena: HTMLElement, url: string, opacidad: number): HTMLElement {
    if (!this.doc) throw new Error("No hay documento para crear la capa de escena");
    const capa = this.doc.createElement("div");
    capa.className = CLASE_CAPA;
    capa.setAttribute("aria-hidden", "true");
    capa.style.backgroundImage = `url("${url}")`;
    capa.style.opacity = String(opacidad);
    escena.appendChild(capa);
    this.capas.add(capa);
    return capa;
  }
}

export function crearGestorEscenas(opciones: OpcionesGestorEscenas): GestorEscenas {
  return new GestorEscenasTema(opciones);
}
