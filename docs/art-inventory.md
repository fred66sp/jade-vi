# Inventario de arte servido de Jade VI

Inventario de los recursos gráficos de Jade VI servidos desde
`public/art/jade-vi/` y `public/favicon.svg`. El arte existente se recortó y
optimizó en `jv-5` y se conectó a la interfaz en `jv-9`. En la épica artística
(`jv-15`) se añadió `emblema.webp` y se extrajeron del paquete provisional
`docs/jade-vi-assets-web.zip` los SVG geométricos de `cabeceras/`, `escenas/`
y `ornamentos/`; `preview/catalogo.png` no se sirve. Las hojas fuente se
conservan intactas y no se referencia arte ajeno.

Las dimensiones de los rasterizados se verificaron sobre los ficheros servidos
y en los SVG se usan los atributos `width`/`height` o su `viewBox`. El peso es
el tamaño real en disco en bytes y kibibytes (1 KiB = 1024 bytes).

Bajo `public/art/jade-vi/` hay 52 ficheros (19 509 327 bytes): 46 de arte
servido (1 504 258 bytes) y 6 hojas fuente (18 005 069 bytes). Añadiendo
`public/favicon.svg` (1 287 bytes), el inventario reúne 53 ficheros.

## 1. Clasificación

- **Disponible y utilizable**: arte existente de mayor calidad (los WebP
  recortados de cabecera, cartela, pie, retratos, portadas, medallas y los
  ornamentos vectoriales previos), `emblema.webp` y `public/favicon.svg`.
  Puede servirse; queda pendiente la aceptación visual del PO.
- **Disponible, necesita optimización**: ningún fichero servido se clasifica
  hoy así con las mediciones actuales. Si el PO exige reducir peso, los
  candidatos a revisar son `emblema.webp` (85,6 KiB) y los SVG provisionales.
- **Provisional o exploratorio**: los 16 SVG nuevos extraídos del paquete
  (`cabeceras/`, `escenas/` y `ornamentos/`). Aportan composición, geometría y
  proporciones, no son ilustraciones definitivas y deben sustituirse o
  aprobarse expresamente. Ya se consumen las escenas de la Cámara de
  Estrategia, la portada (`palacio-dia/noche.svg`) y el bloque de Academia
  (`biblioteca-imperial-dia/noche.svg`).
- **Pendiente de creación**: los recursos definitivos de la sección 4.
- **Heredado que debe sustituirse**: ninguno; los restos heredados de
  CONNECT IV se retiraron en `jv-10`.

`sky.webp`, `cartela.webp`, `footer.webp`, los retratos
(`personaje-0..4.webp`, `rival-0..4.webp`), las portadas de Academia y las
medallas de logro son arte existente de mayor calidad que el de los SVG
provisionales y no deben sustituirse por estos.

## 2. Arte servido por función

### 2.1 Cabecera, marca y pie

| Fichero | Origen | Uso | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---|---|---:|---:|---:|---|
| `sky.webp` | `sky-original.png` | Cabecera panorámica existente | 1920 × 640 | 218 438 | 213,3 | Disponible y utilizable |
| `cartela.webp` | `source/cartela.png` | Cartela de marca original | 1100 × 417 | 120 942 | 118,1 | Disponible y utilizable |
| `emblema.webp` | Derivado de `cartela.webp` | Emblema transparente de marca para eliminar el halo rectangular | 1100 × 417 | 87 686 | 85,6 | Disponible y utilizable |
| `footer.webp` | `source/footer-original.png` | Pie ilustrado existente | 1600 × 533 | 148 594 | 145,1 | Disponible y utilizable |

### 2.2 Cabeceras provisionales

| Fichero | Origen | Uso | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---|---|---:|---:|---:|---|
| `cabeceras/palacio-imperial.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo de cabecera provisional | 1920 × 640 (`viewBox`) | 32 268 | 31,5 | Provisional o exploratorio |
| `cabeceras/montanas-de-jade.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo de cabecera provisional | 1920 × 640 (`viewBox`) | 25 326 | 24,7 | Provisional o exploratorio |
| `cabeceras/jardines-imperiales.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo de cabecera provisional | 1920 × 640 (`viewBox`) | 30 491 | 29,8 | Provisional o exploratorio |
| `cabeceras/gran-muralla.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo de cabecera provisional | 1920 × 640 (`viewBox`) | 23 049 | 22,5 | Provisional o exploratorio |
| `cabeceras/reino-atardecer.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo de cabecera provisional | 1920 × 640 (`viewBox`) | 32 379 | 31,6 | Provisional o exploratorio |

### 2.3 Personalidades y rivales

| Fichero | Origen | Orden | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---|---|---:|---:|---:|---|
| `personaje-0.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `estratega` | 360 × 360 | 32 580 | 31,8 | Disponible y utilizable |
| `personaje-1.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `ingeniera` | 360 × 360 | 32 570 | 31,8 | Disponible y utilizable |
| `personaje-2.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `profesor` | 360 × 360 | 31 918 | 31,2 | Disponible y utilizable |
| `personaje-3.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `aristocrata` | 360 × 360 | 33 580 | 32,8 | Disponible y utilizable |
| `personaje-4.webp` | `source/personajes-sheet.png` | `PERSONAJES_HUMANOS`: `capitan` | 360 × 360 | 32 558 | 31,8 | Disponible y utilizable |
| `rival-0.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `principiante` | 360 × 360 | 27 628 | 27,0 | Disponible y utilizable |
| `rival-1.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `facil` | 360 × 360 | 31 096 | 30,4 | Disponible y utilizable |
| `rival-2.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `normal` | 360 × 360 | 32 858 | 32,1 | Disponible y utilizable |
| `rival-3.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `dificil` | 360 × 360 | 32 804 | 32,0 | Disponible y utilizable |
| `rival-4.webp` | `source/rivales-sheet.png` | `NIVELES_IA`: `experto` | 360 × 360 | 31 806 | 31,1 | Disponible y utilizable |

### 2.4 Portadas de Academia

| Fichero | Origen | Libro | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---|---|---:|---:|---:|---|
| `academia-tablero-y-piezas.webp` | `source/academia-medallas-sheet.png` | Fundamentos del 6x6 | 480 × 581 | 64 344 | 62,8 | Disponible y utilizable |
| `academia-desarrollo-y-centro.webp` | `source/academia-medallas-sheet.png` | Planes y estrategia | 480 × 584 | 67 026 | 65,5 | Disponible y utilizable |
| `academia-jaque-y-jaque-mate.webp` | `source/academia-medallas-sheet.png` | Táctica esencial | 480 × 584 | 68 560 | 67,0 | Disponible y utilizable |
| `academia-promocion-y-finales.webp` | `source/academia-medallas-sheet.png` | Finales en 6x6 | 480 × 589 | 66 234 | 64,7 | Disponible y utilizable |

### 2.5 Medallas de logro

| Fichero | Origen | Forma de logro | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---|---|---:|---:|---:|---|
| `medalla-primera-victoria.webp` | `source/academia-medallas-sheet.png` | `rey` | 220 × 220 | 12 238 | 12,0 | Disponible y utilizable |
| `medalla-racha-tres.webp` | `source/academia-medallas-sheet.png` | `caballo` | 220 × 220 | 11 810 | 11,5 | Disponible y utilizable |
| `medalla-victoria-facil.webp` | `source/academia-medallas-sheet.png` | `torre` | 220 × 220 | 11 058 | 10,8 | Disponible y utilizable |
| `medalla-victoria-dificil.webp` | `source/academia-medallas-sheet.png` | `alfil` | 220 × 220 | 11 454 | 11,2 | Disponible y utilizable |
| `medalla-victoria-experto.webp` | `source/academia-medallas-sheet.png` | `dama` | 220 × 220 | 11 976 | 11,7 | Disponible y utilizable |
| `medalla-victoria-sin-ayudas.webp` | `source/academia-medallas-sheet.png` | `peon` | 220 × 220 | 11 338 | 11,1 | Disponible y utilizable |
| `medalla-diez-partidas.webp` | `source/academia-medallas-sheet.png` | `loto` | 220 × 220 | 12 162 | 11,9 | Disponible y utilizable |
| `medalla-serie-ganada.webp` | `source/academia-medallas-sheet.png` | `montana` | 220 × 220 | 12 892 | 12,6 | Disponible y utilizable |

### 2.6 Ornamentos existentes e icono

| Fichero | Origen | Uso | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---|---|---:|---:|---:|---|
| `separador.svg` | Vector local | Separador ornamental | 320 × 28 (`viewBox`) | 580 | 0,6 | Disponible y utilizable |
| `esquina.svg` | Vector local | Esquina ornamental de la vitrina | 84 × 84 (`viewBox`) | 569 | 0,6 | Disponible y utilizable |
| `filigrana.svg` | Vector local | Filigrana de nubes | 260 × 96 (`viewBox`) | 564 | 0,6 | Disponible y utilizable |
| `celosia.svg` | Vector local | Motivo de celosía de fondo | 72 × 72 (`viewBox`) | 427 | 0,4 | Disponible y utilizable |
| `public/favicon.svg` | Vector local propio | Icono de la aplicación y del manifiesto | 64 × 64 (`viewBox`) | 1 287 | 1,3 | Disponible y utilizable |

### 2.7 Ornamentos provisionales

| Fichero | Origen | Uso | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---|---|---:|---:|---:|---|
| `ornamentos/marco-laca.svg` | Paquete `docs/jade-vi-assets-web.zip` | Marco decorativo provisional | 800 × 520 (`viewBox`) | 610 | 0,6 | Provisional o exploratorio |
| `ornamentos/sello-cinabrio.svg` | Paquete `docs/jade-vi-assets-web.zip` | Sello de cinabrio provisional | 160 × 160 (`viewBox`) | 410 | 0,4 | Provisional o exploratorio |
| `ornamentos/separador-nubes.svg` | Paquete `docs/jade-vi-assets-web.zip` | Separador de nubes provisional | 760 × 75 (`viewBox`) | 387 | 0,4 | Provisional o exploratorio |

### 2.8 Escenas provisionales

| Fichero | Origen | Uso | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---|---|---:|---:|---:|---|
| `escenas/palacio-dia.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo ambiental diurno del hero de la portada | 1920 × 1080 (`viewBox`) | 12 468 | 12,2 | Provisional o exploratorio |
| `escenas/palacio-noche.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo ambiental nocturno del hero de la portada | 1920 × 1080 (`viewBox`) | 12 961 | 12,7 | Provisional o exploratorio |
| `escenas/camara-estrategia-dia.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo de escena diurno provisional | 1920 × 1080 (`viewBox`) | 10 840 | 10,6 | Provisional o exploratorio |
| `escenas/camara-estrategia-noche.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo de escena nocturno provisional | 1920 × 1080 (`viewBox`) | 11 333 | 11,1 | Provisional o exploratorio |
| `escenas/biblioteca-imperial-dia.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo diurno del bloque de Academia de la portada y base de la vista Academia | 1920 × 1080 (`viewBox`) | 15 713 | 15,3 | Provisional o exploratorio |
| `escenas/biblioteca-imperial-noche.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo nocturno del bloque de Academia de la portada y base de la vista Academia | 1920 × 1080 (`viewBox`) | 16 206 | 15,8 | Provisional o exploratorio |
| `escenas/sala-honores-dia.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo diurno previsto para la vista Progreso; aún sin consumo | 1920 × 1080 (`viewBox`) | 10 517 | 10,3 | Provisional o exploratorio |
| `escenas/sala-honores-noche.svg` | Paquete `docs/jade-vi-assets-web.zip` | Fondo nocturno previsto para la vista Progreso; aún sin consumo | 1920 × 1080 (`viewBox`) | 11 010 | 10,8 | Provisional o exploratorio |

## 3. Hojas fuente

| Fichero | Dimensiones | Peso (bytes) | Peso (KiB) | Clasificación |
|---|---:|---:|---:|---|
| `sky-original.png` | 2172 × 724 | 3 079 091 | 3006,9 | Disponible y utilizable (hoja fuente; no referenciar en la interfaz) |
| `source/cartela.png` | 2172 × 724 | 2 761 268 | 2696,6 | Disponible y utilizable (hoja fuente; no referenciar en la interfaz) |
| `source/footer-original.png` | 2172 × 724 | 3 001 033 | 2930,7 | Disponible y utilizable (hoja fuente; no referenciar en la interfaz) |
| `source/personajes-sheet.png` | 2172 × 724 | 3 084 379 | 3012,1 | Disponible y utilizable (hoja fuente; no referenciar en la interfaz) |
| `source/rivales-sheet.png` | 2172 × 724 | 2 879 362 | 2811,9 | Disponible y utilizable (hoja fuente; no referenciar en la interfaz) |
| `source/academia-medallas-sheet.png` | 1774 × 887 | 3 199 936 | 3124,9 | Disponible y utilizable (hoja fuente; no referenciar en la interfaz) |

## 4. Recursos pendientes y solicitudes al PO

Todos los recursos de esta sección están **pendientes de creación** (salvo la
confirmación expresa de conservar un existente indicada en cada caso). Los
nombres son la propuesta para la entrega definitiva; las referencias visuales
son internas del proyecto y no se admite arte ajeno.

### 4.1 Cabeceras panorámicas definitivas

Cada paisaje se entrega en dos ficheros, `-dia` y `-noche`, y sustituye al SVG
provisional del mismo nombre.

| Nombre | Finalidad | Dimensiones / proporción | Transparencia | Composición | Zona de espacio negativo | Tema | Referencias visuales | Sustituye |
|---|---|---|---|---|---|---|---|---|
| `cabeceras/palacio-imperial-dia.webp` y `cabeceras/palacio-imperial-noche.webp` | Cabecera panorámica de palacio imperial | 1920 × 640 (3:1), WebP; 3840 × 1280 si el PO pide 2× | No; paisaje opaco, marca en capa separada con alfa | Paisaje editorial de palacio imperial, horizonte bajo, arquitectura en tercios laterales, gouache, tinta y papel | Centro despejado para la cartela (≈410 px de ancho) y banda inferior sin detalle crítico para la navegación | Ambos: día y noche | `sky.webp`, `cartela.webp`, `emblema.webp`, dirección de [`DESIGN.md`](DESIGN.md) | `cabeceras/palacio-imperial.svg` |
| `cabeceras/montanas-de-jade-dia.webp` y `cabeceras/montanas-de-jade-noche.webp` | Cabecera panorámica de montañas de jade | 1920 × 640 (3:1), WebP; 3840 × 1280 si el PO pide 2× | No; paisaje opaco, marca en capa separada con alfa | Cordillera de jade y celadón, capas de niebla, horizonte bajo, gouache y textura de papel | Centro despejado para la cartela y banda inferior limpia para la navegación | Ambos: día y noche | `sky.webp`, `cartela.webp`, `emblema.webp`, dirección de [`DESIGN.md`](DESIGN.md) | `cabeceras/montanas-de-jade.svg` |
| `cabeceras/jardines-imperiales-dia.webp` y `cabeceras/jardines-imperiales-noche.webp` | Cabecera panorámica de jardines imperiales | 1920 × 640 (3:1), WebP; 3840 × 1280 si el PO pide 2× | No; paisaje opaco, marca en capa separada con alfa | Jardines, celosías y pabellones entre vegetación, horizonte bajo, motivos contenidos | Centro despejado para la cartela y banda inferior sin detalle crítico para la navegación | Ambos: día y noche | `sky.webp`, `cartela.webp`, `emblema.webp`, `separador.svg`, dirección de [`DESIGN.md`](DESIGN.md) | `cabeceras/jardines-imperiales.svg` |
| `cabeceras/gran-muralla-dia.webp` y `cabeceras/gran-muralla-noche.webp` | Cabecera panorámica de la gran muralla | 1920 × 640 (3:1), WebP; 3840 × 1280 si el PO pide 2× | No; paisaje opaco, marca en capa separada con alfa | Muralla y torres en perspectiva amplia, horizonte bajo, celadón y oro envejecido | Centro despejado para la cartela y banda inferior limpia para la navegación | Ambos: día y noche | `sky.webp`, `cartela.webp`, `emblema.webp`, dirección de [`DESIGN.md`](DESIGN.md) | `cabeceras/gran-muralla.svg` |
| `cabeceras/reino-atardecer-dia.webp` y `cabeceras/reino-atardecer-noche.webp` | Cabecera panorámica de reino al atardecer | 1920 × 640 (3:1), WebP; 3840 × 1280 si el PO pide 2× | No; paisaje opaco, marca en capa separada con alfa | Ciudad imperial al atardecer, cielo cálido, siluetas de tejados, gouache y tinta | Centro despejado para la cartela y banda inferior sin detalle crítico para la navegación | Ambos: día y noche | `sky.webp`, `cartela.webp`, `emblema.webp`, dirección de [`DESIGN.md`](DESIGN.md) | `cabeceras/reino-atardecer.svg` |

### 4.2 Escenas definitivas por vista

Cada escena se entrega en `-dia` y `-noche`; los SVG provisionales de `escenas/`
solo sirven como referencia de composición y proporción. Las escenas son
fondos decorativos, sin tablero, piezas, personajes, logotipo ni medallas:
esos elementos se superponen desde la interfaz.

| Nombre | Finalidad | Dimensiones / proporción | Transparencia | Composición | Zona de espacio negativo | Tema | Referencias visuales | Sustituye |
|---|---|---|---|---|---|---|---|---|
| `escenas/camara-estrategia-dia.webp` y `escenas/camara-estrategia-noche.webp` | Escena definitiva de la Cámara de Estrategia (Jugar/Duelo) | 1920 × 1080 (16:9), WebP; 3840 × 2160 si el PO pide 2× | No; fondo opaco, paneles y tablero se superponen | Interior de cámara de estrategia, mesa y celosías al fondo, baja densidad visual en el centro | Centro y zona del tablero/paneles despejados; detalle en bordes y esquinas | Ambos: día y noche | `escenas/camara-estrategia-dia.svg`, `-noche.svg`, arte existente de mayor calidad y dirección de [`DESIGN.md`](DESIGN.md) | `escenas/camara-estrategia-dia.svg` y `-noche.svg` |
| `escenas/palacio-dia.webp` y `escenas/palacio-noche.webp` | Escena definitiva de la vista de palacio (Inicio si se usa fondo por vista) | 1920 × 1080 (16:9), WebP; 3840 × 2160 si el PO pide 2× | No; fondo opaco, tarjetas y contenido se superponen | Patio o salón de palacio con profundidad contenida, arquitectura en laterales | Centro y zonas de lectura despejados; detalle en bordes | Ambos: día y noche | `escenas/palacio-dia.svg`, `-noche.svg`, `sky.webp`, arte existente de mayor calidad y dirección de [`DESIGN.md`](DESIGN.md) | `escenas/palacio-dia.svg` y `-noche.svg` |
| `escenas/biblioteca-imperial-dia.webp` y `escenas/biblioteca-imperial-noche.webp` | Escena definitiva de la Biblioteca Imperial (Academia) | 1920 × 1080 (16:9), WebP; 3840 × 2160 si el PO pide 2× | No; fondo opaco, portadas y contenido se superponen | Estanterías, rollos y mesas de lectura en perspectiva, motivos de celosía | Centro y zona de portadas/lección despejados; detalle en estanterías laterales | Ambos: día y noche | `escenas/biblioteca-imperial-dia.svg`, `-noche.svg`, portadas de Academia existentes y dirección de [`DESIGN.md`](DESIGN.md) | `escenas/biblioteca-imperial-dia.svg` y `-noche.svg` |
| `escenas/sala-honores-dia.webp` y `escenas/sala-honores-noche.webp` | Escena definitiva de la Sala de Honores (Progreso) | 1920 × 1080 (16:9), WebP; 3840 × 2160 si el PO pide 2× | No; fondo opaco, vitrina y estadísticas se superponen | Salón de honores con estandartes y medalleros en laterales, simetría sobria | Centro y zona de vitrina/estadísticas despejados; detalle en bordes | Ambos: día y noche | `escenas/sala-honores-dia.svg`, `-noche.svg`, medallas existentes y dirección de [`DESIGN.md`](DESIGN.md) | `escenas/sala-honores-dia.svg` y `-noche.svg` |
| `escenas/configuracion-dia.webp` y `escenas/configuracion-noche.webp` (a confirmar por el PO) | Escena definitiva de Configuración si se mantiene fondo por vista | 1920 × 1080 (16:9), WebP; 3840 × 2160 si el PO pide 2× | No; fondo opaco, paneles de ajustes se superponen | Detalle de interior de palacio o taller de ajustes, muy contenido y de bajo contraste | Centro y zona de controles despejados; detalle en bordes | Ambos: día y noche | Arte existente de mayor calidad y dirección de [`DESIGN.md`](DESIGN.md) | Sin provisional previo; se crea si el PO lo aprueba |

### 4.3 Pie definitivo

| Nombre | Finalidad | Dimensiones / proporción | Transparencia | Composición | Zona de espacio negativo | Tema | Referencias visuales | Sustituye |
|---|---|---|---|---|---|---|---|---|
| `footer-dia.webp` y `footer-noche.webp` (o confirmación de `footer.webp` para ambos temas) | Pie ilustrado definitivo si el PO pide variante por tema | 1600 × 533 (3:1), WebP | No; fondo opaco; el texto se superpone con degradado | Franja panorámica de paisaje o interior de palacio, detalle en laterales y borde superior | Banda inferior central reservada al texto del pie y su degradado | Ambos: día y noche | `footer.webp`, `sky.webp`, `cartela.webp`, dirección de [`DESIGN.md`](DESIGN.md) | `footer.webp` solo si el PO pide variante por tema; si no, mantener `footer.webp` |

### 4.4 Ornamentos definitivos

| Nombre | Finalidad | Dimensiones / proporción | Transparencia | Composición | Zona de espacio negativo | Tema | Referencias visuales | Sustituye |
|---|---|---|---|---|---|---|---|---|
| `ornamentos/marco-laca-definitivo` (SVG o WebP con alfa) | Marco de laca y filetes de oro para paneles y vitrinas | 800 × 520 (`viewBox`, proporción ≈ 20:13) | Sí; alfa para superponer sobre paneles | Marco perimetral de laca con filetes de oro envejecido y esquinas contenidas | Centro vacío para el contenido del panel | Ambos: día y noche | `ornamentos/marco-laca.svg`, `esquina.svg`, dirección de [`DESIGN.md`](DESIGN.md) | `ornamentos/marco-laca.svg` |
| `ornamentos/sello-cinabrio-definitivo` (SVG o WebP con alfa) | Sello de cinabrio para marcas e insignias | 160 × 160 (1:1) | Sí; alfa | Sello cuadrado de cinabrio con marco y carácter o motivo central legible | Centro con motivo; sin texto pequeño que dependa del color | Ambos: día y noche | `ornamentos/sello-cinabrio.svg`, `cartela.webp`, dirección de [`DESIGN.md`](DESIGN.md) | `ornamentos/sello-cinabrio.svg` |
| `ornamentos/separador-nubes-definitivo` (SVG o WebP con alfa) | Separador de nubes para cabeceras y secciones | 760 × 75 (proporción ≈ 10:1) | Sí; alfa | Línea de nubes estilizada con motivo central simétrico | Zona central de la línea sin masa que compita con títulos | Ambos: día y noche | `ornamentos/separador-nubes.svg`, `separador.svg`, `filigrana.svg`, dirección de [`DESIGN.md`](DESIGN.md) | `ornamentos/separador-nubes.svg` |

Al aprobarse los recursos definitivos deben retirarse los SVG provisionales de
`cabeceras/`, `escenas/` y `ornamentos/`, y actualizar el manifiesto y la
caché de la PWA. No se sustituirá ningún arte existente de mayor calidad sin
decisión expresa del PO.

## 5. Límites

- Las dimensiones y pesos son mediciones de fichero, no de render final en
  navegador.
- No se ha verificado visualmente en navegador el render de `emblema.webp`, de
  las cabeceras provisionales, de las escenas (incluidas las de la portada y
  la Academia) ni de los ornamentos nuevos, ni su legibilidad, contraste o
  comportamiento responsive; queda pendiente la aceptación visual del PO.
- El paquete `docs/jade-vi-assets-web.zip` es exploratorio y su
  `preview/catalogo.png` no se sirve. Los SVG nuevos no sustituyen a los
  retratos, medallas, portadas, cartela, cielo o pie existentes.
- El inventario cubre todo el arte servido por la interfaz; los restos
  heredados de CONNECT IV se retiraron en `jv-10` y no se referencia arte
  ajeno.
