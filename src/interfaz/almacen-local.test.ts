// @vitest-environment jsdom
/** Adaptador de localStorage: lectura conservada y fallo de escritura con cuota llena. */
import { afterEach, describe, expect, it } from "vitest";
import { crearAlmacenLocal } from "./almacen-local.ts";

const original = window.localStorage;

function usar(storage: Storage): void {
  Object.defineProperty(window, "localStorage", { value: storage, configurable: true, writable: true });
}

afterEach(() => {
  usar(original);
});

describe("almacén local", () => {
  it("con la cuota llena conserva la lectura y devuelve false al escribir", () => {
    const datos = new Map<string, string>([["jade-vi.historial", "guardado"]]);
    usar({
      get length() {
        return datos.size;
      },
      clear: () => datos.clear(),
      getItem: (clave) => datos.get(clave) ?? null,
      key: (indice) => [...datos.keys()][indice] ?? null,
      removeItem: (clave) => {
        datos.delete(clave);
      },
      setItem: () => {
        throw new Error("cuota llena");
      },
    });
    const almacen = crearAlmacenLocal();
    expect(almacen).not.toBeNull();
    expect(almacen?.obtener("jade-vi.historial")).toBe("guardado");
    expect(almacen?.poner("jade-vi.logros", "[]")).toBe(false);
    expect(datos.has("jade-vi.logros")).toBe(false);
  });

  it("con almacenamiento disponible escribe, lee, lista y elimina claves", () => {
    const datos = new Map<string, string>();
    usar({
      get length() {
        return datos.size;
      },
      clear: () => datos.clear(),
      getItem: (clave) => datos.get(clave) ?? null,
      key: (indice) => [...datos.keys()][indice] ?? null,
      removeItem: (clave) => {
        datos.delete(clave);
      },
      setItem: (clave, valor) => {
        datos.set(clave, valor);
      },
    });
    const almacen = crearAlmacenLocal();
    expect(almacen?.poner("jade-vi.preferencias", "{}")).toBe(true);
    expect(almacen?.obtener("jade-vi.preferencias")).toBe("{}");
    expect(almacen?.claves()).toEqual(["jade-vi.preferencias"]);
    almacen?.quitar("jade-vi.preferencias");
    expect(almacen?.obtener("jade-vi.preferencias")).toBeNull();
  });
});
