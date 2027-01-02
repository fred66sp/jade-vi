/**
 * Guarda de arquitectura: el motor, la IA, el dominio, la persistencia, la
 * progresión y la Academia son capas puras. No importan Vue, componentes ni la
 * interfaz, y solo el adaptador de la interfaz toca el almacenamiento del
 * navegador.
 */
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { parse as parseSfc } from "vue/compiler-sfc";

function sinPruebas(modulos: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(modulos).filter(([ruta]) => !ruta.endsWith(".test.ts")));
}

const capasConPruebas = import.meta.glob(
  [
    "./motor/**/*.ts",
    "./ia/**/*.ts",
    "./dominio/**/*.ts",
    "./persistencia/**/*.ts",
    "./progresion/**/*.ts",
    "./academia/**/*.ts",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

const capas = sinPruebas(capasConPruebas);

const interfaz = sinPruebas(
  import.meta.glob(["./interfaz/**/*.ts", "./interfaz/**/*.vue"], {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>,
);

const motorJade = Object.fromEntries(Object.entries(capas).filter(([ruta]) => ruta.startsWith("./motor/")));

const capasDeJuego = Object.fromEntries(
  Object.entries(capas).filter(
    ([ruta]) => ruta.startsWith("./motor/") || ruta.startsWith("./ia/") || ruta.startsWith("./dominio/"),
  ),
);

const cuatroCapasNuevas = Object.fromEntries(
  Object.entries(capasConPruebas).filter(
    ([ruta]) =>
      ruta.startsWith("./dominio/") ||
      ruta.startsWith("./persistencia/") ||
      ruta.startsWith("./progresion/") ||
      ruta.startsWith("./academia/"),
  ),
);

function importsDeTypeScript(codigo: string, nombre = "modulo.ts"): string[] {
  const fuente = ts.createSourceFile(nombre, codigo, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
  const rutas: string[] = [];
  const registrar = (nodo: ts.Expression | undefined): void => {
    if (nodo && (ts.isStringLiteral(nodo) || ts.isNoSubstitutionTemplateLiteral(nodo))) rutas.push(nodo.text);
  };
  const visitar = (nodo: ts.Node): void => {
    if (ts.isImportDeclaration(nodo) || ts.isExportDeclaration(nodo)) {
      registrar(nodo.moduleSpecifier);
    } else if (ts.isCallExpression(nodo) && nodo.expression.kind === ts.SyntaxKind.ImportKeyword) {
      registrar(nodo.arguments[0]);
    } else if (ts.isImportEqualsDeclaration(nodo) && ts.isExternalModuleReference(nodo.moduleReference)) {
      registrar(nodo.moduleReference.expression);
    }
    ts.forEachChild(nodo, visitar);
  };
  ts.forEachChild(fuente, visitar);
  return rutas;
}

function fuentesDeModulo(ruta: string, fuente: string): string[] {
  if (!ruta.endsWith(".vue")) return [fuente];
  const { descriptor } = parseSfc(fuente, { filename: ruta });
  return [descriptor.script?.content, descriptor.scriptSetup?.content].filter(
    (codigo): codigo is string => typeof codigo === "string",
  );
}

function importsDeModulo(ruta: string, fuente: string): string[] {
  return fuentesDeModulo(ruta, fuente).flatMap((codigo) => importsDeTypeScript(codigo, ruta));
}

function rutasImportadas(fuente: string): string[] {
  return importsDeTypeScript(fuente);
}

function resolverRelativa(desde: string, especificador: string): string | null {
  if (!especificador.startsWith(".")) return null;
  const partes = desde.split("/").slice(0, -1);
  for (const parte of especificador.split("/")) {
    if (parte === "" || parte === ".") continue;
    if (parte === "..") partes.pop();
    else partes.push(parte);
  }
  return partes.join("/");
}

const matrizCapas: Record<string, readonly string[]> = {
  motor: ["motor"],
  ia: ["ia", "motor"],
  dominio: ["dominio", "ia", "motor"],
  persistencia: ["persistencia", "dominio", "ia", "motor"],
  progresion: ["progresion", "dominio", "ia", "motor", "persistencia"],
  academia: ["academia", "motor"],
};

function validarModuloPuro(ruta: string, fuente: string): string[] {
  const capa = ruta.split("/")[1] ?? "";
  const permitidas = matrizCapas[capa] ?? [];
  const errores: string[] = [];
  for (const importada of importsDeModulo(ruta, fuente)) {
    const resuelta = resolverRelativa(ruta, importada);
    if (resuelta === null) {
      errores.push(`${ruta}: import externo no permitido ${importada}`);
      continue;
    }
    const destino = resuelta.split("/")[1] ?? "";
    if (!permitidas.includes(destino)) {
      errores.push(`${ruta}: import de capa no permitida ${importada}`);
    } else if (destino !== capa && resuelta !== `./${destino}/index.ts`) {
      errores.push(`${ruta}: import no público ${importada} (usa ./${destino}/index.ts)`);
    }
  }
  return errores;
}

function validarInterfaz(ruta: string, fuente: string): string[] {
  const errores: string[] = [];
  for (const importada of importsDeModulo(ruta, fuente)) {
    const resuelta = resolverRelativa(ruta, importada);
    if (resuelta === null) {
      if (importada !== "vue") errores.push(`${ruta}: import externo no permitido ${importada}`);
      continue;
    }
    const esApp = resuelta.endsWith("/App.vue") && ruta !== resuelta;
    const esCapaPublica = /^\.\/(?:motor|ia|dominio|persistencia|progresion|academia)\/index\.ts$/.test(
      resuelta,
    );
    if (esApp) {
      errores.push(`${ruta}: componente o módulo importa App.vue`);
    } else if (!resuelta.startsWith("./interfaz/") && !esCapaPublica) {
      errores.push(`${ruta}: import no permitido ${importada}`);
    }
  }
  return errores;
}

function cicloUi(modulos: Record<string, string>): string[] | null {
  const grafo = new Map<string, string[]>();
  for (const [ruta, fuente] of Object.entries(modulos)) {
    const destinos = importsDeModulo(ruta, fuente)
      .map((importada) => resolverRelativa(ruta, importada))
      .filter((destino): destino is string => destino !== null && destino in modulos);
    grafo.set(ruta, destinos);
  }
  const estado = new Map<string, "visitando" | "hecho">();
  const pila: string[] = [];
  const visitar = (nodo: string): string[] | null => {
    const actual = estado.get(nodo);
    if (actual === "visitando") return [...pila.slice(pila.indexOf(nodo)), nodo];
    if (actual === "hecho") return null;
    estado.set(nodo, "visitando");
    pila.push(nodo);
    for (const destino of grafo.get(nodo) ?? []) {
      const ciclo = visitar(destino);
      if (ciclo) return ciclo;
    }
    pila.pop();
    estado.set(nodo, "hecho");
    return null;
  };
  for (const nodo of grafo.keys()) {
    const ciclo = visitar(nodo);
    if (ciclo) return ciclo;
  }
  return null;
}

describe("arquitectura", () => {
  it("hay capas que revisar", () => {
    expect(Object.keys(capas).length).toBeGreaterThan(16);
  });

  it("motor, IA y dominio nuevos no importan Vue, interfaz ni persistencia", () => {
    for (const [ruta, fuente] of Object.entries(capasDeJuego)) {
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).not.toBe("vue");
        expect(importada, ruta).not.toContain("interfaz");
        expect(importada, ruta).not.toContain("persistencia");
        expect(importada, ruta).not.toContain(".vue");
        expect(importada, ruta).not.toContain("heredado");
      }
      expect(fuente, ruta).not.toContain("localStorage");
      expect(fuente, ruta).not.toContain("document.");
    }
  });

  it("persistencia, progresión y Academia nuevos son puros y no usan heredados", () => {
    for (const [ruta, fuente] of Object.entries(capas)) {
      if (
        !ruta.startsWith("./persistencia/") &&
        !ruta.startsWith("./progresion/") &&
        !ruta.startsWith("./academia/")
      ) {
        continue;
      }
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).not.toBe("vue");
        expect(importada, ruta).not.toContain("interfaz");
        expect(importada, ruta).not.toContain(".vue");
        expect(importada, ruta).not.toContain("heredado");
      }
      expect(fuente, ruta).not.toContain("localStorage");
      expect(fuente, ruta).not.toContain("document.");
    }
  });

  it("la Academia nueva solo consume el motor y módulos propios", () => {
    for (const [ruta, fuente] of Object.entries(capas)) {
      if (!ruta.startsWith("./academia/")) continue;
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).toMatch(/^(?:\.\/|\.\.\/motor\/)/);
      }
    }
  });

  it("solo el adaptador de la interfaz toca localStorage", () => {
    for (const [ruta, fuente] of Object.entries(interfaz)) {
      if (ruta.endsWith("almacen-local.ts")) continue;
      expect(fuente, ruta).not.toContain("localStorage");
    }
  });

  it("el motor nuevo de Jade VI solo importa módulos relativos del propio motor", () => {
    expect(Object.keys(motorJade).length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(motorJade).some((ruta) => ruta.endsWith("/catalogo.ts"))).toBe(true);
    for (const [ruta, fuente] of Object.entries(motorJade)) {
      expect(fuente, ruta).not.toMatch(/\brequire\s*\(/);
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).toMatch(/^\.\/[a-z-]+\.ts$/);
        expect(importada, ruta).not.toContain("heredado");
      }
    }
  });

  it("el motor nuevo no usa APIs de navegador, reloj, red ni azar global", () => {
    const prohibidos: readonly (readonly [string, RegExp])[] = [
      ["localStorage", /\blocalStorage\b/],
      ["document", /\bdocument\b/],
      ["window", /\bwindow\b/],
      ["Worker", /\bWorker\b/],
      ["fetch", /\bfetch\b/],
      ["Math.random", /\bMath\.random\b/],
      ["Date", /\bDate\b/],
      ["setTimeout", /\bsetTimeout\b/],
      ["setInterval", /\bsetInterval\b/],
      ["XMLHttpRequest", /\bXMLHttpRequest\b/],
      ["WebSocket", /\bWebSocket\b/],
      ["DOM", /\bDOM\b/],
      ["SVG", /\bsvg\b/i],
    ];
    for (const [ruta, fuente] of Object.entries(motorJade)) {
      for (const [nombre, patron] of prohibidos) {
        expect(fuente, `${ruta} usa ${nombre}`).not.toMatch(patron);
      }
    }
  });

  it("las variantes solo aparecen como datos en el catálogo, sin motores paralelos", () => {
    const literalesVariantes =
      /(imperial|caballeria|los-alamos|RNBQKR|RNBQKN|RNQKNR|Imperial|Caballería|Los Álamos)/;
    const posicionesIniciales = /rnbqkr\/pppppp|rnbqkn\/pppppp|rnqknr\/pppppp/i;
    for (const [ruta, fuente] of Object.entries(motorJade)) {
      expect(ruta, ruta).not.toMatch(/(imperial|caballeria|los-alamos)/);
      if (ruta.endsWith("/catalogo.ts")) continue;
      expect(fuente, ruta).not.toMatch(literalesVariantes);
      expect(fuente, ruta).not.toMatch(posicionesIniciales);
      expect(fuente, ruta).not.toMatch(/switch\s*\(\s*(?:estado\.)?variante\b/);
    }
  });

  it("las capas nuevas de dominio, persistencia, progresión y Academia no conservan conceptos de Connect IV", () => {
    const conceptos =
      /\b(?:columnas?|gravedad|fichas?(?:\s+circulares)?|conectar\s+cuatro|conecta\s+cuatro)\b/i;
    // En las lecciones de ajedrez «columna» y «fila» son términos del tablero 6×6,
    // no la columna de descenso de Connect IV; gravedad y fichas siguen vetadas.
    const conceptosAcademia =
      /\b(?:gravedad|fichas?(?:\s+circulares)?|conectar\s+cuatro|conecta\s+cuatro)\b/i;
    expect(Object.keys(cuatroCapasNuevas).length).toBeGreaterThan(8);
    for (const [ruta, fuente] of Object.entries(cuatroCapasNuevas)) {
      const esAcademia = ruta.startsWith("./academia/");
      expect(fuente, ruta).not.toMatch(esAcademia ? conceptosAcademia : conceptos);
    }
  });

  it("la persistencia nueva usa claves jade-vi. y no claves de Connect IV", () => {
    const registro = capas["./persistencia/registro.ts"];
    expect(registro).toBeTruthy();
    expect(registro).toContain("jade-vi.instantanea");
    expect(registro).toContain("jade-vi.preferencias");
    expect(registro).toContain("jade-vi.historial");
    expect(registro).toContain("jade-vi.logros");
    expect(registro).not.toContain("connect4.");
  });

  it("no conserva restos heredados de CONNECT IV", () => {
    expect(Object.keys(import.meta.glob("./**/heredado/**/*", { eager: true }))).toEqual([]);
    const rutasRetiradas = [
      "public/art/cartela.webp",
      "public/art/parlor-original.webp",
      "public/art/sky-original.webp",
      "docs/connect-iv-v3/README.md",
      "docs/prototype-old-style/index.html",
      "docs/art-exploration/inventario.md",
      "docs/informe-final.md",
      "HANDOFF.md",
    ];
    for (const ruta of rutasRetiradas) {
      expect(() => readFileSync(ruta, "utf8"), ruta).toThrow();
    }
  });

  it("cada capa pura respeta la matriz de dependencias y los imports públicos", () => {
    for (const [ruta, fuente] of Object.entries(capas)) {
      expect(validarModuloPuro(ruta, fuente), ruta).toEqual([]);
    }
  });

  it("la interfaz solo importa capas públicas, vue y módulos propios, y no importa App", () => {
    for (const [ruta, fuente] of Object.entries(interfaz)) {
      expect(validarInterfaz(ruta, fuente), ruta).toEqual([]);
    }
  });

  it("la interfaz no tiene ciclos de importación", () => {
    expect(cicloUi(interfaz)).toBeNull();
  });

  it("las guardas rechazan casos negativos de matriz, imports públicos, App y ciclos", () => {
    expect(validarModuloPuro("./motor/malo.ts", 'import { VARIANTES } from "../ia/index.ts";')).not.toEqual(
      [],
    );
    expect(
      validarModuloPuro("./dominio/malo.ts", 'import type { Preferencias } from "../persistencia/index.ts";'),
    ).not.toEqual([]);
    expect(
      validarModuloPuro("./persistencia/malo.ts", 'import { crearEstadoInicial } from "../motor/reglas.ts";'),
    ).not.toEqual([]);
    expect(validarModuloPuro("./ia/malo.ts", 'import { VARIANTES } from "./index.ts";')).toEqual([]);
    expect(
      validarModuloPuro("./dominio/malo.ts", 'const modulo = import("../academia/index.ts");'),
    ).not.toEqual([]);
    expect(validarModuloPuro("./motor/malo.ts", 'import { describe } from "vitest";')).not.toEqual([]);
    expect(
      validarInterfaz(
        "./interfaz/Malo.vue",
        '<script setup lang="ts">import { VARIANTES } from "../motor/reglas.ts";</script>',
      ),
    ).not.toEqual([]);
    expect(
      validarInterfaz(
        "./interfaz/Malo.vue",
        '<script setup lang="ts">import App from "../app/App.vue";</script>',
      ),
    ).not.toEqual([]);
    expect(
      validarInterfaz(
        "./interfaz/comun/Malo.vue",
        '<script setup lang="ts">import App from "../app/App.vue";</script>',
      ),
    ).not.toEqual([]);
    expect(
      validarInterfaz(
        "./interfaz/App.vue",
        '<script setup lang="ts">import { VARIANTES } from "../motor/index.ts";</script>',
      ),
    ).toEqual([]);
    expect(
      cicloUi({
        "./interfaz/A.vue": '<script setup lang="ts">import B from "./B.vue";</script>',
        "./interfaz/B.vue": '<script setup lang="ts">import A from "./A.vue";</script>',
      }),
    ).not.toBeNull();
    expect(
      cicloUi({
        "./interfaz/A.vue": '<script setup lang="ts">import B from "./B.vue";</script>',
        "./interfaz/B.vue": '<script setup lang="ts">const b = 1;</script>',
      }),
    ).toBeNull();
  });

  it("el glob de la interfaz cubre recursivamente todos los módulos y las siete áreas", () => {
    const recorrido = readdirSync("src/interfaz", { recursive: true, encoding: "utf8" })
      .map((ruta) => `./interfaz/${ruta.replaceAll("\\", "/")}`)
      .filter((ruta) => (ruta.endsWith(".ts") || ruta.endsWith(".vue")) && !ruta.endsWith(".test.ts"))
      .sort();
    expect(Object.keys(interfaz).sort()).toEqual(recorrido);
    for (const area of ["app", "inicio", "comun", "juego", "preparacion", "academia", "progreso"]) {
      expect(
        Object.keys(interfaz).some((ruta) => ruta.startsWith(`./interfaz/${area}/`)),
        area,
      ).toBe(true);
    }
  });
});
