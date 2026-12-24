# Jade VI — Documento de relevo

## Estado actual

Jade VI es un clon de `connect-4-app`, preparado para convertirse en un juego
de ajedrez 6×6 para navegador. El proyecto vive en:

`/home/alfredo/PROJECTS/jade-vi`

En Windows también es accesible como:

`\\wsl.localhost\Ubuntu\home\alfredo\PROJECTS\jade-vi`

La implementación del ajedrez 6×6 todavía no ha comenzado. La aplicación sigue
conteniendo el motor y la interfaz de Connect 4 heredados, a propósito: primero
se preparó la infraestructura y el paquete visual para que el siguiente agente
pueda implementar sobre una base verificable.

## Trabajo realizado

### Infraestructura

- Clon Git independiente creado desde `/home/alfredo/PROJECTS/connect-4-app`.
- Rama local actual: `main`.
- Nombre npm actualizado a `jade-vi`.
- Descripción npm actualizada a `Jade VI — Ajedrez 6×6 inspirado en los palacios de la China imperial`.
- Scripts heredados disponibles: `dev`, `build`, `preview`, `test`, `typecheck` y `lint`.
- Dependencias instaladas con `npm ci --ignore-scripts`.
- CodeGraph inicializado en el checkout de Jade VI; tiene índice propio.
- No se ha publicado ni enviado ningún cambio a un remoto.

### Verificación

- `npm run typecheck`: correcto.
- `npm test`: correcto.
- 16 suites de tests.
- 228 tests pasando.

La instalación de npm reportó vulnerabilidades. No se ejecutó `npm audit fix
--force` porque podría introducir cambios de versiones no solicitados.

### Dirección de producto y diseño

La referencia funcional es [Mini Chess](https://www.minichess.app/), pero Jade
VI debe ser una experiencia propia, inspirada en palacios de la China imperial.

La dirección aprobada es ilustración 2D editorial: gouache, tinta, textura de
papel, celadón, jade, cinabrio, laca negra, marfil y oro envejecido. No usar
fotografía, render 3D ni estética victoriana.

La página debe conservar la estructura de Connect 4:

1. Cabecera panorámica con marca central.
2. Navegación principal.
3. Hero con el tablero y los controles de juego.
4. Cuatro modos de juego.
5. Franja de instrucciones.
6. Selector de personalidades.
7. Selector de rivales/IA.
8. Academia con cuatro lecciones.
9. Vitrina de honores/progreso.
10. Footer ilustrado.

Importante: el juego es ajedrez 6×6 real. No debe conservar conceptos de
Connect 4 como fichas circulares, gravedad, columnas, conectar cuatro/seis o
alinear piezas. La interfaz debe hablar de piezas, casillas legales, capturas,
turnos, jaque, historial y movimientos.

## Assets preparados

Los assets están en `public/art/jade-vi/`.

Actualmente contiene fuentes PNG ilustradas:

- `sky-original.png`: cabecera panorámica imperial.
- `source/cartela.png`: emblema `JADE VI / AJEDREZ 6×6`.
- `source/footer-original.png`: composición para el pie.
- `source/personajes-sheet.png`: hoja con cinco personalidades.
- `source/rivales-sheet.png`: hoja con cinco rivales.
- `source/academia-medallas-sheet.png`: cuatro cubiertas de Academia y ocho medallas.

Estos assets son fuentes de arte, no están todavía conectados a Vue ni
optimizados para producción. La siguiente tarea visual es recortar las hojas,
exportar assets individuales y convertirlos a WebP siguiendo el patrón del
proyecto original:

- `personaje-0-original.webp` a `personaje-4-original.webp`.
- `rival-0-original.webp` a `rival-4-original.webp`.
- `academia-libro-*.webp`.
- `medalla-*-lista.webp` y, si hace falta, versiones grandes.
- `sky-*.webp`, `cartela.webp` y `footer-original.webp`.

Se decidió mantenerlos bajo `public/art/jade-vi/` mientras conviven con los
assets heredados de Connect 4. No mezclar ni sobreescribir todavía los ficheros
de `public/art/` raíz.

## Commits relevantes

- `78d2d7c chore: bootstrap Jade VI from Connect IV`
- `0f0824d feat: add Jade VI illustrated art sources`

El checkout está limpio después de esos commits. La rama local `main` está por
delante de la referencia remota heredada; no cambiar el remoto sin confirmación.

## Próximos pasos recomendados

1. Recortar y optimizar los assets fuente en nombres individuales.
2. Crear un inventario de arte específico para Jade VI y actualizar el service worker cuando los assets finales estén definidos.
3. Escribir un PRD y un documento de diseño propios de Jade VI.
4. Sustituir el motor Connect 4 por un motor puro de ajedrez 6×6.
5. Definir la variante exacta: disposición inicial, piezas permitidas, promoción, enroque, jaque/mate, tablas y reglas de victoria.
6. Reemplazar el tablero SVG y los textos de Connect 4 por la interfaz de ajedrez 6×6.
7. Adaptar IA, persistencia, Academia, progreso y tests al nuevo dominio.
8. Mantener separación entre motor/dominio puros y Vue/DOM.
9. Ejecutar typecheck, tests, lint y build tras cada bloque relevante.

## Precauciones para el siguiente agente

- No asumir que el motor actual sirve para ajedrez: su modelo es de Connect 4,
  con 6 filas, 7 columnas y gravedad.
- No usar los textos, nombres de personajes ni conceptos de Connect 4 como
  producto final.
- No borrar assets heredados hasta que la nueva interfaz deje de referenciarlos.
- Consultar CodeGraph antes de hacer cambios estructurales y mantener el índice
  propio de este checkout.
- Los archivos de arte generados son ilustraciones de referencia/producción;
  revisar dimensiones, recorte, peso y legibilidad antes de conectarlos a la UI.
