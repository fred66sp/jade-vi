# Inventario de arte servido de Jade VI

Inventario de los recursos de arte de Jade VI que sirve la interfaz desde
`public/art/jade-vi/` y `public/favicon.svg`. El recorte y la optimización se
realizaron como prerrequisito de `jv-9`; la tarea `jv-5` sigue abierta en el
tablero. Las hojas fuente se conservan intactas y el arte heredado de
`public/art/` raíz se mantiene aislado para `jv-10`; la interfaz nueva no
referencia ninguna de esas fuentes ni de ese arte heredado.

Las dimensiones se midieron con `sharp` sobre cada fichero servido y el peso es
el tamaño real en disco en bytes y kibibytes (un kibibyte equivale a 1024
bytes).

## 1. Hojas fuente

| Fichero | Dimensiones | Peso (bytes) |
|---|---|---:|
| `sky-original.png` | 2172 × 724 | 3 079 091 |
| `source/cartela.png` | 2172 × 724 | 2 761 268 |
| `source/footer-original.png` | 2172 × 724 | 3 001 033 |
| `source/personajes-sheet.png` | 2172 × 724 | 3 084 379 |
| `source/rivales-sheet.png` | 2172 × 724 | 2 879 362 |
| `source/academia-medallas-sheet.png` | 1774 × 887 | 3 199 936 |

## 2. Arte servido

### 2.1 Cabecera, cartela y pie

| Fichero | Origen | Uso | Dimensiones | Peso (bytes) | Peso (KB) |
|---|---|---|---|---:|---:|
| `sky.webp` | `sky-original.png` | Cabecera panorámica | 1920 × 640 | 218 438 | 213,3 |
| `cartela.webp` | `source/cartela.png` | Emblema de marca | 1100 × 417 | 120 942 | 118,1 |
| `footer.webp` | `source/footer-original.png` | Pie ilustrado | 1600 × 533 | 148 594 | 145,1 |

### 2.2 Personalidades y rivales

| Fichero | Origen | Orden | Dimensiones | Peso (bytes) | Peso (KB) |
|---|---|---|---|---:|---:|
| `personaje-0.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `estratega` | 360 × 360 | 32 580 | 31,8 |
| `personaje-1.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `ingeniera` | 360 × 360 | 32 570 | 31,8 |
| `personaje-2.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `profesor` | 360 × 360 | 31 918 | 31,2 |
| `personaje-3.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `aristocrata` | 360 × 360 | 33 580 | 32,8 |
| `personaje-4.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `capitan` | 360 × 360 | 32 558 | 31,8 |
| `rival-0.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `principiante` | 360 × 360 | 27 628 | 27,0 |
| `rival-1.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `facil` | 360 × 360 | 31 096 | 30,4 |
| `rival-2.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `normal` | 360 × 360 | 32 858 | 32,1 |
| `rival-3.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `dificil` | 360 × 360 | 32 804 | 32,0 |
| `rival-4.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `experto` | 360 × 360 | 31 806 | 31,1 |

### 2.3 Portadas de Academia

| Fichero | Origen | Libro | Dimensiones | Peso (bytes) | Peso (KB) |
|---|---|---|---|---:|---:|
| `academia-tablero-y-piezas.webp` | `source/academia-medallas-sheet.png` | Fundamentos del 6x6 | 480 × 581 | 64 344 | 62,8 |
| `academia-desarrollo-y-centro.webp` | `source/academia-medallas-sheet.png` | Planes y estrategia | 480 × 584 | 67 026 | 65,5 |
| `academia-jaque-y-jaque-mate.webp` | `source/academia-medallas-sheet.png` | Táctica esencial | 480 × 584 | 68 560 | 67,0 |
| `academia-promocion-y-finales.webp` | `source/academia-medallas-sheet.png` | Finales en 6x6 | 480 × 589 | 66 234 | 64,7 |

### 2.4 Medallas de logro

| Fichero | Origen | Forma de logro | Dimensiones | Peso (bytes) | Peso (KB) |
|---|---|---|---|---:|---:|
| `medalla-primera-victoria.webp` | `source/academia-medallas-sheet.png` | `rey` | 220 × 220 | 12 238 | 12,0 |
| `medalla-racha-tres.webp` | `source/academia-medallas-sheet.png` | `caballo` | 220 × 220 | 11 810 | 11,5 |
| `medalla-victoria-facil.webp` | `source/academia-medallas-sheet.png` | `torre` | 220 × 220 | 11 058 | 10,8 |
| `medalla-victoria-dificil.webp` | `source/academia-medallas-sheet.png` | `alfil` | 220 × 220 | 11 454 | 11,2 |
| `medalla-victoria-experto.webp` | `source/academia-medallas-sheet.png` | `dama` | 220 × 220 | 11 976 | 11,7 |
| `medalla-victoria-sin-ayudas.webp` | `source/academia-medallas-sheet.png` | `peon` | 220 × 220 | 11 338 | 11,1 |
| `medalla-diez-partidas.webp` | `source/academia-medallas-sheet.png` | `loto` | 220 × 220 | 12 162 | 11,9 |
| `medalla-serie-ganada.webp` | `source/academia-medallas-sheet.png` | `montana` | 220 × 220 | 12 892 | 12,6 |

### 2.5 Ornamentos e icono

| Fichero | Origen | Uso | Dimensiones | Peso (bytes) | Peso (KB) |
|---|---|---|---|---:|---:|
| `separador.svg` | Vector local | Separador ornamental | 320 × 28 | 580 | 0,6 |
| `esquina.svg` | Vector local | Esquina ornamental de la vitrina | 84 × 84 | 569 | 0,6 |
| `filigrana.svg` | Vector local | Filigrana de nubes | 260 × 96 | 564 | 0,6 |
| `celosia.svg` | Vector local | Motivo de celosía de fondo | 72 × 72 | 427 | 0,4 |
| `public/favicon.svg` | Vector local propio | Icono de la aplicación y del manifiesto | 64 × 64 (`viewBox`) | 1 287 | 1,3 |

## 3. Límites

- Las dimensiones y pesos anteriores son mediciones de fichero, no de render
  final en navegador.
- No se ha verificado visualmente la presentación del arte en navegador ni su
  uso offline real; queda pendiente la aceptación visual del PO.
- El inventario no incluye el arte heredado de `public/art/` raíz, que se
  conserva aislado para `jv-10` y no forma parte de la interfaz nueva.
