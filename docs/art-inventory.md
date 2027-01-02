# Inventario de arte servido de Jade VI

Inventario de los recursos gráficos servidos desde `public/art/jade-vi/` y
`public/favicon.svg`. Las integraciones artísticas `jv-15`, `jv-19`, `jv-24` y los refinamientos
artísticos v3 `jv-26` y v4 `jv-27` sustituyeron los recursos provisionales por
los paquetes entregados por el PO; `jv-27` no añadió recursos nuevos y reutilizó
los retratos, portadas, escenas, ornamentos y texturas existentes. El
refinamiento de El duelo (`jv-37`) reutiliza esos mismos recursos y no añade
arte nuevo. El refinamiento posterior de El duelo (`jv-38`) integra en
`public/art/jade-vi/duelo/` una selección optimizada de
`docs/jade-vi-duelo-texturas.zip`: casillas de jade y marfil, texturas de
paneles, barras de turno y botones, más una esquina ornamental SVG propia. La
corrección `jv-39` añade diez retratos medallón transparentes derivados de los
retratos originales para su presentación en El duelo, sin modificar los
originales. La integración `jv-41` añade cuatro medallones de resumen para la
portada en `public/art/jade-vi/portada/`, derivados de los PNG de la v2
(`docs/jade-vi-portada-cuatro-bloques-assets-v2.zip`); los PNG originales de
1254 × 1254 se conservan como fuente en `docs/art-originals/portada-medallones/`
y no se sirven. La misma tarea `jv-41` incorpora cuatro iconos para los botones
del hero en `public/art/jade-vi/portada/botones/`, derivados de los PNG de
`docs/jade-vi-portada-iconos-botones.zip`, con los originales conservados en
`docs/art-originals/portada-iconos-botones/`. El rediseño visual de la sección
Configuración (`jv-42`) reutiliza recursos existentes (piezas blancas y negras,
retratos, texturas jade, cinabrio y madera, `esquina.svg` y `boton-jade`) sin
añadir ni retirar ficheros servidos; los ornamentos preparados (`cartela`,
`dragon`, `borla`, `ondas`, `bambu`, `oro`) siguen sin consumo. La revisión
visual de Configuración y cabeceras interiores (`jv-42`) reutiliza tres
recursos ya servidos (`portada/botones/configurar.webp`,
`portada/botones/academia.webp` y `portada/honors-medallion.webp`) como
medallones de las cabeceras interiores, sin añadir ni retirar ficheros. La
ampliación de la Academia con capitulares ilustradas (`jv-56`) incorpora tres
recursos WebP con alfa en `public/art/jade-vi/capitulares/` (`e`, `u` y `c`) a
partir de tres PNG RGBA de 1254 × 1254 entregados por el PO, procesados con la
CLI `vips` (libvips 8.18.0); los PNG originales intactos se conservan en
`docs/art-originals/capitulares/` y no se sirven. La sustitución de iconos
(`jv-57`) reemplaza los ocho recursos de portada de `jv-41` (cuatro
`portada/*-medallion.webp` y cuatro `portada/botones/*.webp`) por los iconos
sin medallón circular entregados en `jade-vi-iconos-v2.zip`, conservando
exactamente sus rutas y nombres; el paquete ya incluye los ocho WebP finales a
256 × 256 y 128 × 128 px con alfa, que se sirven byte a byte sin recodificar, y
los ocho PNG originales de 400 × 400 px (carpeta `originales/` del ZIP) se
conservan con SHA-256 idéntico en `docs/art-originals/portada-medallones/` y
`docs/art-originals/portada-iconos-botones/` (sustituyendo a los PNG anteriores
de 1254 × 1254 px) y no se sirven. El refinamiento de la navegación principal
(`jv-58`) incorpora seis pictogramas ilustrados WebP nuevos en
`public/art/jade-vi/menu/` (`inicio`, `sonido-activo`, `sonido-silenciado`,
`tema-claro`, `tema-oscuro` y `tema-automatico`) servidos byte a byte desde
`jade-vi-menu-iconos.zip`, con sus seis PNG originales de 400 × 400 px conservados
con SHA-256 idéntico en `docs/art-originals/menu/` sin servirse, y reutiliza por
ruta —sin copiar ni duplicar ficheros— cuatro iconos ya servidos
(`portada/botones/jugar.webp`, `portada/botones/academia.webp`,
`portada/honors-medallion.webp` y `portada/botones/configurar.webp`) para Jugar,
Academia, Progreso y Configuración. La ampliación de la Academia (`jv-61`)
incorpora cuatro portadas WebP nuevas (`academia-ataque-doble.webp`,
`academia-clavadas-y-enfiladas.webp`, `academia-estructura-de-peones.webp` y
`academia-defensa-y-contraataque.webp`) servidas byte a byte desde
`docs/jade-vi-academia-ampliacion-assets.zip`, con sus cuatro PNG originales de
1136 × 1384 px conservados con SHA-256 idéntico en
`docs/art-originals/academia-ampliacion/`, y cuatro capitulares WebP con alfa
(`capitulares/a.webp`, `capitulares/l.webp`, `capitulares/p.webp` y
`capitulares/d.webp`) servidas también byte a byte desde el mismo paquete, con
la hoja original `capitulares-a-l-p-d.png` de 1254 × 1254 px RGBA conservada
con SHA-256 idéntico en `docs/art-originals/capitulares/`. La integración de las
fichas narrativas incorpora diez ilustraciones WebP de cuerpo entero con alfa en
`public/art/jade-vi/fichas-personajes/`, servidas byte a byte desde
`docs/jade-vi-fichas-personajes.zip` (fuente de entrega local cuyo descarte
autorizó el PO; ruta histórica) sin recodificar, reescalar ni recolorear, y
conserva intactos los diez retratos pequeños ya aprobados; el ZIP incluía además
`fichas-personajes.json` y `HISTORIAS.md` como fuentes legibles del contenido y
`PROMPT-ORQUESTADOR.md` como documento de entrega, ninguno de los cuales se
sirve. El texto narrativo versionado vive en `src/interfaz/textos.ts`, y las
ilustraciones vivas en `public/art/jade-vi/fichas-personajes/*.webp`. El
refinamiento imperial del modal de fichas incorpora el icono ilustrado de cierre
`public/art/jade-vi/cerrar.webp`, servido byte a byte desde el WebP
`docs/cerrar.webp` (ruta histórica; descarte autorizado por el PO), con su PNG
original de 400 × 400 px conservado sin modificar y versionado en
`docs/art-originals/fichas-personajes/cerrar.png`; reutiliza
`duelo/esquina-imperial.svg` y `ornamentos/separador.webp` sin duplicar ficheros
y conserva las diez ilustraciones de `fichas-personajes/`, sus narraciones y los
retratos existentes. El arte se sirve en
local, sin recursos externos en ejecución. Al añadir o modificar recursos gráficos se actualizan siempre
este inventario y el catálogo PDF local, siguiendo `.explanations/art-catalog/AGENTS.md`.

Las dimensiones se verificaron sobre los ficheros servidos y, en los SVG, en
sus atributos `width`/`height` o `viewBox`. El peso es el tamaño real en disco
en bytes y kibibytes (1 KiB = 1024 bytes). La conversión a WebP se realizó con
la codificación WebP de Chromium (canvas) desde los PNG originales y, en
`jv-38` y `jv-41`, con libvips (sharp) desde los PNG del paquete de texturas de
El duelo o de los medallones de portada, y en `jv-56` con la CLI `vips`
(libvips 8.18.0), sin reampliación artificial; en `jv-57` los ocho WebP
sustituidos se sirven directamente como los entrega `jade-vi-iconos-v2.zip`,
sin reescalado ni recodificación local; en `jv-58` los seis WebP de `menu/`
también se sirven byte a byte tal como vienen en `jade-vi-menu-iconos.zip`; en
`jv-61` las cuatro portadas y las cuatro capitulares nuevas de Academia se
sirven igualmente byte a byte tal como vienen en
`jade-vi-academia-ampliacion-assets.zip`; las
excepciones de normalización se indican en cada sección. La verificación de carga en render real de `jv-23` confirmó que el arte
servido carga sin errores y sin peticiones externas; el refinamiento v3
(`jv-26`) se registra en la sección 22 de [`verificacion.md`](verificacion.md),
el v4 (`jv-27`), que reutiliza los recursos existentes, en la sección 25, el
refinamiento de El duelo (`jv-38`) en la sección 27 y la corrección de retratos
medallón (`jv-39`) en la sección 28. La sustitución de los ocho iconos sin
medallón circular (`jv-57`) se registra en la sección 35 de
[`verificacion.md`](verificacion.md). La aceptación visual del PO de `jv-39`
quedó registrada el 2026-12-26 y las de `jv-57` y `jv-58` el 2026-12-27 (esta
última en la sección 36 de [`verificacion.md`](verificacion.md)).

## 1. Clasificación

- **Disponible e integrado**: recursos v2 consumidos por la interfaz
  (cabeceras, escenas, piezas, retratos, condecoraciones, pie, separador,
  portadas de Academia y texturas aplicadas a tokens), recursos v3 de `jv-26`
  (emblema, escena de portada día/noche, ilustraciones de acceso y mitades del
  pie), materiales de El duelo de `jv-38` (`duelo/*`), retratos medallón con
  alfa de `jv-39` (`retratos/medallones/*`, consumidos en El duelo) y
  paneles de resumen de portada (`portada/*-medallion.webp`) e iconos de los
  botones del hero (`portada/botones/*.webp`) incorporados en `jv-41` y
  sustituidos en `jv-57` por los iconos y emblemas sin medallón circular de
  `jade-vi-iconos-v2.zip` en las mismas rutas. El
  rediseño de Configuración (`jv-42`) no añade ni retira ficheros: reutiliza
  los recursos ya disponibles e integrados (piezas blancas y negras, retratos,
  texturas jade, cinabrio y madera, `esquina.svg` y `duelo/boton-jade.webp`);
  la revisión visual de cabeceras interiores reutiliza `portada/botones/configurar.webp`,
  `portada/botones/academia.webp` y `portada/honors-medallion.webp` como iconos
  de cabecera (sus ficheros se sustituyen en `jv-57` junto con los demás iconos,
  en las mismas rutas). Las capitulares ilustradas de Academia de `jv-56`
  (`capitulares/e.webp`, `capitulares/u.webp` y `capitulares/c.webp`) también
  están disponibles e integradas en el primer párrafo didáctico de las
  lecciones; las cuatro capitulares nuevas de `jv-61` (`capitulares/a.webp`,
  `capitulares/l.webp`, `capitulares/p.webp` y `capitulares/d.webp`) se integran
  igual en las lecciones V–VIII, y las cuatro portadas nuevas
  (`academia-ataque-doble.webp`, `academia-clavadas-y-enfiladas.webp`,
  `academia-estructura-de-peones.webp` y
  `academia-defensa-y-contraataque.webp`) en el índice de Academia. Los seis iconos de navegación de `jv-58` (`menu/inicio.webp`,
  `menu/sonido-activo.webp`, `menu/sonido-silenciado.webp`,
  `menu/tema-claro.webp`, `menu/tema-oscuro.webp` y `menu/tema-automatico.webp`)
  también están disponibles e integrados en la barra de navegación principal, que
  reutiliza además los cuatro WebP citados arriba sin duplicarlos. Las diez
  ilustraciones de fichas de personajes y adversarios
  (`fichas-personajes/*.webp`) están disponibles e integradas en el diálogo
  modal único `FichaPersonaje.vue`; se cargan solo al abrir cada ficha y no se
  precargan en el service worker. El icono de cierre `cerrar.webp` está
  disponible e integrado en el mismo diálogo, también sin precarga.
- **Disponible y preparado**: recursos v2 convertidos y servidos que aún no
  tienen consumo visual directo (`ornamentos/cartela.webp`,
  `ornamentos/dragon.webp`, `ornamentos/borla.webp` y las texturas
  `pergamino`, `ondas`, `bambu` y `oro`). Quedan disponibles para las vistas
  posteriores de la épica.
- **Fuente no consumida directamente**: `footer.webp` (1600 × 533) se conserva
  fuera del directorio servido, en `docs/art-originals/footer.webp`, como fuente
  de los recortes `pie/izquierda.webp` y `pie/derecha.webp`; la interfaz no lo
  carga ni se despliega.
- **Descartado**: portadas `jade-vi-tratados-v2.zip`, recortes de ornamentos
  con bordes cortados y recursos descartados del paquete v3 (`paisajes`,
  `footer.png`, hojas de referencia y heroes de baja resolución); se detalla el
  motivo en la sección 4.
- **Retirado del directorio servido**: los SVG provisionales de `cabeceras/`,
  `escenas/` y `ornamentos/`, las medallas, retratos y paisajes sustituidos, y
  los derivados `sky.webp` y `cartela.webp`. Las hojas fuente originales se
  conservan fuera de `public/`.

## 2. Arte servido por función

### 2.1 Cabeceras panorámicas

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `cabeceras/palacio.webp` | `docs/jade-vi-paisajes-v2.zip` → `paisajes/palacio.png` | Rotación de cabeceras; Inicio, duelo y resto de vistas | 1672 × 941 | WebP sin alfa | 418 120 | 408,3 | Disponible e integrado |
| `cabeceras/palacio-nocturno.webp` | `docs/jade-vi-paisajes-v2.zip` → `paisajes/palacio-nocturno.png` | Rotación de cabeceras | 1672 × 941 | WebP sin alfa | 422 320 | 412,4 | Disponible e integrado |
| `cabeceras/jardin-amanecer.webp` | `docs/jade-vi-paisajes-v2.zip` → `paisajes/jardin-amanecer.png` | Rotación de cabeceras | 1672 × 941 | WebP sin alfa | 449 022 | 438,5 | Disponible e integrado |
| `cabeceras/jardin-ocaso.webp` | `docs/jade-vi-paisajes-v2.zip` → `paisajes/jardin-ocaso.png` | Rotación de cabeceras | 1672 × 941 | WebP sin alfa | 425 512 | 415,5 | Disponible e integrado |
| `cabeceras/montanas.webp` | `docs/jade-vi-paisajes-v2.zip` → `paisajes/montanas.png` | Rotación de cabeceras | 1672 × 941 | WebP sin alfa | 392 830 | 383,6 | Disponible e integrado |

Limitaciones: paisajes opacos en proporción 16:9; la cabecera los encuadra con
`object-fit: cover` y una posición vertical por paisaje. En anchos estrechos el
recorte puede ocultar parte de la arquitectura lateral; la aceptación visual
del PO decidirá ajustes de encuadre.

### 2.2 Escenas ambientales

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `escenas/camara-estrategia-dia.webp` | `jade-vi-escenas-dia-noche.zip` → `camara-estrategia-dia.webp` | Escena diurna del duelo (`--jv-escena-duelo`) | 1672 × 941 | WebP sin alfa | 566 572 | 553,3 | Disponible e integrado |
| `escenas/camara-estrategia-noche.webp` | `docs/jade-vi-camara-estrategia-v2.zip` → `camara-estrategia-oscuro.png` | Escena nocturna del duelo | 1672 × 941 | WebP sin alfa | 313 478 | 306,1 | Disponible e integrado |
| `escenas/biblioteca-imperial-dia.webp` | `jade-vi-escenas-dia-noche.zip` → `biblioteca-imperial-dia.webp` | Escena diurna de la vista Academia (`--jv-escena-biblioteca`) | 1672 × 941 | WebP sin alfa | 551 562 | 538,6 | Disponible e integrado |
| `escenas/biblioteca-imperial-noche.webp` | `docs/jade-vi-biblioteca-imperial-v2.zip` → `biblioteca-imperial-oscuro.png` | Escena nocturna de la vista Academia | 1672 × 941 | WebP sin alfa | 330 004 | 322,3 | Disponible e integrado |
| `escenas/sala-honores-dia.webp` | `jade-vi-escenas-dia-noche.zip` → `sala-honores-dia.webp` | Escena diurna de Progreso y Configuración (`--jv-escena-honores`) | 1672 × 941 | WebP sin alfa | 527 848 | 515,5 | Disponible; integrada en Progreso (`jv-22`) y Configuración (`jv-23`) |
| `escenas/sala-honores-noche.webp` | `docs/jade-vi-sala-honores-v2.zip` → `sala-honores-oscuro.png` | Escena nocturna de Progreso y Configuración | 1672 × 941 | WebP sin alfa | 358 910 | 350,5 | Disponible; integrada en Progreso (`jv-22`) y Configuración (`jv-23`) |

Limitaciones: las escenas son fondos opacos sin transparencia; la interfaz las
integra con máscara de fundido inferior y capas de color para garantizar
legibilidad. La revisión de encuadre por dispositivo y la aceptación visual
del PO quedan pendientes.

### 2.3 Piezas de ajedrez

Las doce piezas v2 se normalizaron a un lienzo común de 256 × 360 px con alfa:
se recortó cada PNG a su caja de transparencia, se alineó la base en la misma
línea y se redujo el conjunto negro a 0,95 para igualar la escala visual con
el conjunto blanco. No se reamplió ninguna pieza.

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `piezas/blancas-rey.webp` | `docs/jade-vi-piezas-v2.zip` → `blancas/rey.png` | Rey blanco | 256 × 360 | WebP con alfa | 17 592 | 17,2 | Disponible e integrado |
| `piezas/blancas-dama.webp` | `docs/jade-vi-piezas-v2.zip` → `blancas/dama.png` | Dama blanca | 256 × 360 | WebP con alfa | 17 974 | 17,6 | Disponible e integrado |
| `piezas/blancas-torre.webp` | `docs/jade-vi-piezas-v2.zip` → `blancas/torre.png` | Torre blanca | 256 × 360 | WebP con alfa | 15 604 | 15,2 | Disponible e integrado |
| `piezas/blancas-alfil.webp` | `docs/jade-vi-piezas-v2.zip` → `blancas/alfil.png` | Alfil blanco | 256 × 360 | WebP con alfa | 14 312 | 14,0 | Disponible e integrado |
| `piezas/blancas-caballo.webp` | `docs/jade-vi-piezas-v2.zip` → `blancas/caballo.png` | Caballo blanco | 256 × 360 | WebP con alfa | 19 534 | 19,1 | Disponible e integrado |
| `piezas/blancas-peon.webp` | `docs/jade-vi-piezas-v2.zip` → `blancas/peon.png` | Peón blanco | 256 × 360 | WebP con alfa | 11 344 | 11,1 | Disponible e integrado |
| `piezas/negras-rey.webp` | `docs/jade-vi-piezas-v2.zip` → `negras/rey.png` | Rey negro | 256 × 360 | WebP con alfa | 19 202 | 18,8 | Disponible e integrado |
| `piezas/negras-dama.webp` | `docs/jade-vi-piezas-v2.zip` → `negras/dama.png` | Dama negra | 256 × 360 | WebP con alfa | 18 812 | 18,4 | Disponible e integrado |
| `piezas/negras-torre.webp` | `docs/jade-vi-piezas-v2.zip` → `negras/torre.png` | Torre negra | 256 × 360 | WebP con alfa | 17 560 | 17,1 | Disponible e integrado |
| `piezas/negras-alfil.webp` | `docs/jade-vi-piezas-v2.zip` → `negras/alfil.png` | Alfil negro | 256 × 360 | WebP con alfa | 15 764 | 15,4 | Disponible e integrado |
| `piezas/negras-caballo.webp` | `docs/jade-vi-piezas-v2.zip` → `negras/caballo.png` | Caballo negro | 256 × 360 | WebP con alfa | 20 660 | 20,2 | Disponible e integrado |
| `piezas/negras-peon.webp` | `docs/jade-vi-piezas-v2.zip` → `negras/peon.png` | Peón negro | 256 × 360 | WebP con alfa | 12 786 | 12,5 | Disponible e integrado |

Limitaciones: los PNG fuente tienen alfa binario (0 o 255); el suavizado de
borde depende del escalado del navegador a tamaño de casilla. La
correspondencia de tipos (`rey`, `dama`, `torre`, `alfil`, `caballo`, `peon`) y
bandos se comprueba en `src/interfaz/arte.test.ts`.

### 2.4 Retratos de personalidades y adversarios

Los diez retratos v2 son tarjetas rectangulares opacas con marco y motivos
propios; se normalizaron a 434 × 362 px (recortando 1 px del borde derecho en
los originales de 435 px). Se conservan intactos y se usan en Portada,
Configuración y el resto de vistas. En El duelo se consumen los retratos
medallón con alfa descritos en 2.4.1, sin marco circular ni recorte CSS
adicional.

| Fichero | Origen | Correspondencia | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `retratos/estratega.webp` | `docs/jade-vi-personajes-v2.zip` → `estratega.png` | `PERSONAJES_HUMANOS`: `estratega` | 434 × 362 | WebP sin alfa | 45 458 | 44,4 | Disponible e integrado |
| `retratos/ingeniera.webp` | `docs/jade-vi-personajes-v2.zip` → `ingeniera.png` | `PERSONAJES_HUMANOS`: `ingeniera` | 434 × 362 | WebP sin alfa | 43 998 | 43,0 | Disponible e integrado |
| `retratos/profesor.webp` | `docs/jade-vi-personajes-v2.zip` → `profesor.png` | `PERSONAJES_HUMANOS`: `profesor` | 434 × 362 | WebP sin alfa | 46 942 | 45,8 | Disponible e integrado |
| `retratos/aristocrata.webp` | `docs/jade-vi-personajes-v2.zip` → `aristocrata.png` | `PERSONAJES_HUMANOS`: `aristocrata` | 434 × 362 | WebP sin alfa | 42 972 | 42,0 | Disponible e integrado |
| `retratos/capitan.webp` | `docs/jade-vi-personajes-v2.zip` → `capitan.png` | `PERSONAJES_HUMANOS`: `capitan` | 434 × 362 | WebP sin alfa | 46 206 | 45,1 | Disponible e integrado |
| `retratos/aprendiz.webp` | `docs/jade-vi-personajes-v2.zip` → `aprendiz.png` | `NIVELES_IA`: `principiante` (El Aprendiz) | 434 × 362 | WebP sin alfa | 45 200 | 44,1 | Disponible e integrado |
| `retratos/erudito.webp` | `docs/jade-vi-personajes-v2.zip` → `erudito.png` | `NIVELES_IA`: `facil` (El Erudito) | 434 × 362 | WebP sin alfa | 44 412 | 43,4 | Disponible e integrado |
| `retratos/general.webp` | `docs/jade-vi-personajes-v2.zip` → `general.png` | `NIVELES_IA`: `normal` (El General) | 434 × 362 | WebP sin alfa | 46 520 | 45,4 | Disponible e integrado |
| `retratos/emperador.webp` | `docs/jade-vi-personajes-v2.zip` → `emperador.png` | `NIVELES_IA`: `dificil` (El Emperador) | 434 × 362 | WebP sin alfa | 45 772 | 44,7 | Disponible e integrado |
| `retratos/emperatriz.webp` | `docs/jade-vi-personajes-v2.zip` → `emperatriz.png` | `NIVELES_IA`: `experto` (La Emperatriz) | 434 × 362 | WebP sin alfa | 50 434 | 49,3 | Disponible e integrado |

Limitaciones: los PNG originales tienen canal alfa completamente opaco
(255); los recortes conservan sus esquinas y marcos pintados. La
correspondencia con las identidades existentes se verificó por orden de las
láminas y por `NIVELES_IA`/`PERSONAJES_HUMANOS`; la revisión estética queda
para el PO.

### 2.4.1 Retratos medallón con alfa para El duelo (`jv-39`)

Derivados de los diez retratos originales de 434 × 362 px, que se conservan sin
cambios. Cada ficha aisla el medallón completo (marco dorado, incrustaciones de
jade y motivos) mediante una máscara individual ajustada a su contorno real,
con alfa suavizado y sin halo del fondo exterior. El lienzo se normaliza a
448 × 448 px, con el medallón centrado y un ancho visual homogéneo de 400 px
sin deformar la imagen (reescalado uniforme de ≈3 %); el recorte superior e
inferior ya presente en los originales se conserva. En El duelo se muestran con `object-fit: contain`, sin
`border-radius`, máscaras CSS ni recortes adicionales.

| Fichero | Origen | Correspondencia | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `retratos/medallones/estratega.webp` | `retratos/estratega.webp` | `PERSONAJES_HUMANOS`: `estratega` | 448 × 448 | WebP con alfa | 54 542 | 53,3 | Disponible e integrado en El duelo |
| `retratos/medallones/ingeniera.webp` | `retratos/ingeniera.webp` | `PERSONAJES_HUMANOS`: `ingeniera` | 448 × 448 | WebP con alfa | 51 158 | 50,0 | Disponible e integrado en El duelo |
| `retratos/medallones/profesor.webp` | `retratos/profesor.webp` | `PERSONAJES_HUMANOS`: `profesor` | 448 × 448 | WebP con alfa | 55 578 | 54,3 | Disponible e integrado en El duelo |
| `retratos/medallones/aristocrata.webp` | `retratos/aristocrata.webp` | `PERSONAJES_HUMANOS`: `aristocrata` | 448 × 448 | WebP con alfa | 51 164 | 50,0 | Disponible e integrado en El duelo |
| `retratos/medallones/capitan.webp` | `retratos/capitan.webp` | `PERSONAJES_HUMANOS`: `capitan` | 448 × 448 | WebP con alfa | 54 342 | 53,1 | Disponible e integrado en El duelo |
| `retratos/medallones/aprendiz.webp` | `retratos/aprendiz.webp` | `NIVELES_IA`: `principiante` (El Aprendiz) | 448 × 448 | WebP con alfa | 52 486 | 51,3 | Disponible e integrado en El duelo |
| `retratos/medallones/erudito.webp` | `retratos/erudito.webp` | `NIVELES_IA`: `facil` (El Erudito) | 448 × 448 | WebP con alfa | 51 664 | 50,5 | Disponible e integrado en El duelo |
| `retratos/medallones/general.webp` | `retratos/general.webp` | `NIVELES_IA`: `normal` (El General) | 448 × 448 | WebP con alfa | 54 666 | 53,4 | Disponible e integrado en El duelo |
| `retratos/medallones/emperador.webp` | `retratos/emperador.webp` | `NIVELES_IA`: `dificil` (El Emperador) | 448 × 448 | WebP con alfa | 53 722 | 52,5 | Disponible e integrado en El duelo |
| `retratos/medallones/emperatriz.webp` | `retratos/emperatriz.webp` | `NIVELES_IA`: `experto` (La Emperatriz) | 448 × 448 | WebP con alfa | 57 758 | 56,4 | Disponible e integrado en El duelo |

Limitaciones: el medallón de los originales ya llega recortado por el borde
superior e inferior de la tarjeta; no se rellena arte fuera de la ilustración
existente. Las máscaras se verificaron sobre fondo a cuadros y sobre jade
oscuro; el PO revisó el resultado y lo aceptó visualmente el 2026-12-26.

### 2.5 Condecoraciones de logro

Los recortes originales `jade-vi-condecoraciones-v2.zip` presentaban defectos:
`en-racha` y `maestro-maquina` carecían de anillo y placa, y
`rival-domado`, `cabeza-fria`, `a-pulso`, `veterano` y `serie-ganada` estaban
recortados en algún borde. Para conservar la correspondencia con los ocho
logros reales y una silueta común por estado, cada condecoración se reconstruyó
a 128 × 128 px con alfa: anillo de plantilla de `primera-victoria` (dorado o
plateado), campo interior y motivo original de cada logro, y motivo aislado
para `racha_tres` (caballo) y `victoria_experto` (dragón). Esta
reconstrucción es una corrección viable del recorte, no una fuente original
completa.

| Fichero | Origen | Logro y estado | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `condecoraciones/primera_victoria.webp` | `jade-vi-condecoraciones-v2.zip` → `primera-victoria-original.png` | `primera_victoria` · conseguida | 128 × 128 | WebP con alfa | 8 074 | 7,9 | Disponible e integrado |
| `condecoraciones/primera_victoria-bloqueada.webp` | `jade-vi-condecoraciones-v2.zip` → `primera-victoria-bloqueada.png` | `primera_victoria` · bloqueada | 128 × 128 | WebP con alfa | 6 528 | 6,4 | Disponible e integrado |
| `condecoraciones/racha_tres.webp` | `jade-vi-condecoraciones-v2.zip` → `en-racha-original.png` | `racha_tres` · conseguida | 128 × 128 | WebP con alfa | 7 168 | 7,0 | Disponible e integrado (reconstruida) |
| `condecoraciones/racha_tres-bloqueada.webp` | `jade-vi-condecoraciones-v2.zip` → `en-racha-bloqueada.png` | `racha_tres` · bloqueada | 128 × 128 | WebP con alfa | 6 054 | 5,9 | Disponible e integrado (reconstruida) |
| `condecoraciones/victoria_facil.webp` | `jade-vi-condecoraciones-v2.zip` → `rival-domado-original.png` | `victoria_facil` · conseguida | 128 × 128 | WebP con alfa | 7 434 | 7,3 | Disponible e integrado |
| `condecoraciones/victoria_facil-bloqueada.webp` | `jade-vi-condecoraciones-v2.zip` → `rival-domado-bloqueada.png` | `victoria_facil` · bloqueada | 128 × 128 | WebP con alfa | 6 254 | 6,1 | Disponible e integrado |
| `condecoraciones/victoria_dificil.webp` | `jade-vi-condecoraciones-v2.zip` → `cabeza-fria-original.png` | `victoria_dificil` · conseguida | 128 × 128 | WebP con alfa | 7 466 | 7,3 | Disponible e integrado |
| `condecoraciones/victoria_dificil-bloqueada.webp` | `jade-vi-condecoraciones-v2.zip` → `cabeza-fria-bloqueada.png` | `victoria_dificil` · bloqueada | 128 × 128 | WebP con alfa | 6 370 | 6,2 | Disponible e integrado |
| `condecoraciones/victoria_experto.webp` | `jade-vi-condecoraciones-v2.zip` → `maestro-maquina-original.png` | `victoria_experto` · conseguida | 128 × 128 | WebP con alfa | 7 670 | 7,5 | Disponible e integrado (reconstruida) |
| `condecoraciones/victoria_experto-bloqueada.webp` | `jade-vi-condecoraciones-v2.zip` → `maestro-maquina-bloqueada.png` | `victoria_experto` · bloqueada | 128 × 128 | WebP con alfa | 6 172 | 6,0 | Disponible e integrado (reconstruida) |
| `condecoraciones/victoria_sin_ayudas.webp` | `jade-vi-condecoraciones-v2.zip` → `a-pulso-original.png` | `victoria_sin_ayudas` · conseguida | 128 × 128 | WebP con alfa | 7 530 | 7,4 | Disponible e integrado |
| `condecoraciones/victoria_sin_ayudas-bloqueada.webp` | `jade-vi-condecoraciones-v2.zip` → `a-pulso-bloqueada.png` | `victoria_sin_ayudas` · bloqueada | 128 × 128 | WebP con alfa | 6 086 | 5,9 | Disponible e integrado |
| `condecoraciones/diez_partidas.webp` | `jade-vi-condecoraciones-v2.zip` → `veterano-original.png` | `diez_partidas` · conseguida | 128 × 128 | WebP con alfa | 7 786 | 7,6 | Disponible e integrado |
| `condecoraciones/diez_partidas-bloqueada.webp` | `jade-vi-condecoraciones-v2.zip` → `veterano-bloqueada.png` | `diez_partidas` · bloqueada | 128 × 128 | WebP con alfa | 6 670 | 6,5 | Disponible e integrado |
| `condecoraciones/serie_ganada.webp` | `jade-vi-condecoraciones-v2.zip` → `serie-ganada-original.png` | `serie_ganada` · conseguida | 128 × 128 | WebP con alfa | 7 666 | 7,5 | Disponible e integrado |
| `condecoraciones/serie_ganada-bloqueada.webp` | `jade-vi-condecoraciones-v2.zip` → `serie-ganada-bloqueada.png` | `serie_ganada` · bloqueada | 128 × 128 | WebP con alfa | 6 474 | 6,3 | Disponible e integrado |

Limitaciones: los estados bloqueados usan su propia ilustración plateada; no
se aplica filtro CSS de desaturación. La correspondencia con los ocho logros
del dominio está en `src/interfaz/arte.ts` y `src/interfaz/arte.test.ts`.

### 2.6 Portadas de Academia

Se conservan las cuatro portadas existentes por su mayor resolución y
coherencia con la colección; `jade-vi-tratados-v2.zip` se descartó (sección 4).
La ampliación `jv-61` añade cuatro portadas nuevas servidas byte a byte desde
`docs/jade-vi-academia-ampliacion-assets.zip`, con sus PNG originales de
1136 × 1384 px conservados en `docs/art-originals/academia-ampliacion/`.

| Fichero | Origen | Tratado | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `academia-tablero-y-piezas.webp` | `docs/art-originals/source/academia-medallas-sheet.png` | Fundamentos del 6×6 | 480 × 581 | WebP sin alfa | 64 344 | 62,8 | Disponible e integrado |
| `academia-desarrollo-y-centro.webp` | `docs/art-originals/source/academia-medallas-sheet.png` | Planes y estrategia | 480 × 584 | WebP sin alfa | 67 026 | 65,5 | Disponible e integrado |
| `academia-jaque-y-jaque-mate.webp` | `docs/art-originals/source/academia-medallas-sheet.png` | Táctica esencial | 480 × 584 | WebP sin alfa | 68 560 | 67,0 | Disponible e integrado |
| `academia-promocion-y-finales.webp` | `docs/art-originals/source/academia-medallas-sheet.png` | Finales en 6×6 | 480 × 589 | WebP sin alfa | 66 234 | 64,7 | Disponible e integrado |
| `academia-ataque-doble.webp` | `docs/jade-vi-academia-ampliacion-assets.zip` → `originales/academia-ataque-doble.png` (1136 × 1384) | El ataque doble | 480 × 584 | WebP sin alfa | 126 274 | 123,3 | Disponible e integrado |
| `academia-clavadas-y-enfiladas.webp` | `docs/jade-vi-academia-ampliacion-assets.zip` → `originales/academia-clavadas-y-enfiladas.png` (1136 × 1384) | Clavadas y enfiladas | 480 × 584 | WebP sin alfa | 129 294 | 126,3 | Disponible e integrado |
| `academia-estructura-de-peones.webp` | `docs/jade-vi-academia-ampliacion-assets.zip` → `originales/academia-estructura-de-peones.png` (1136 × 1384) | Estructura de peones | 480 × 584 | WebP sin alfa | 133 274 | 130,2 | Disponible e integrado |
| `academia-defensa-y-contraataque.webp` | `docs/jade-vi-academia-ampliacion-assets.zip` → `originales/academia-defensa-y-contraataque.png` (1136 × 1384) | Defensa y contraataque | 480 × 584 | WebP sin alfa | 142 110 | 138,8 | Disponible e integrado |

#### 2.6.1 Capitulares ilustradas de Academia (`jv-56`)

Tres placas cuadradas de jade con marco dorado y letra oro (`E`, `U` y `C`)
entregadas como PNG individuales de 1254 × 1254 px, 4 canales RGBA y esquinas
exteriormente transparentes (`alpha = 0`). Los originales tenían márgenes y
tamaños de placa distintos (caja de `alpha >= 32` medida en píxel: `E` en
`x = 53, y = 61, 1146 × 1133`; `U` en `x = 91, y = 99, 1067 × 1061`; `C` en
`x = 66, y = 73, 1121 × 1112`). Se procesaron de forma determinista con la CLI
`vips` (libvips 8.18.0), sin ampliar ni deformar (escala uniforme única, sin
`vscale`):

1. `vips extract_area` al recuadro exacto de la placa (mismas coordenadas de
   arriba), retirando el margen transparente original.
2. `vips resize` con escala uniforme `232 / max(ancho, alto)` y `--kernel
   lanczos3`, para que el lado mayor visible quede en 232 px.
3. `vips embed` centrado sobre lienzo común de 256 × 256 px con `--extend
   background --background "0 0 0 0"` (margen transparente nuevo de 12 px a
   izquierda y derecha en las tres, y de 12–14 px arriba y abajo según la
   proporción natural de cada placa).
4. `vips webpsave` con `--Q 88 --alpha-q 100 --effort 6 --smart-subsample`
   (canal alfa a máxima fidelidad). Se precargan en el service worker
   (`jade-vi-v12`).

Los tres ficheros servidos se volvieron a leer en bruto tras codificar: son
256 × 256 px, RGBA con alfa (`hasAlpha`), con `alpha = 0` en las esquinas y con
recuadro de `alpha >= 32` y de `alpha >= 128` idénticos dentro de cada fichero
(columna «Placa visible» y «Márgenes» de la tabla). El ancho visible es 232 px
en las tres y las alturas son 229, 231 y 230 px (diferencia máxima de 2 px para
no deformar las proporciones originales).

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `capitulares/e.webp` | `docs/art-originals/capitulares/capitular-e.png` (original entregado `Inicial E en jade imperial-2.png`) | Capitular de párrafos con inicial «E»: lecciones I («El tablero…») y II («En la variante…»). Placa visible 232 × 229; márgenes L 12, T 13, R 12, B 14 px | 256 × 256 | WebP con alfa | 21 538 | 21,0 | Disponible e integrado |
| `capitulares/u.webp` | `docs/art-originals/capitulares/capitular-u.png` (original entregado `Inicial U en jade imperial y oro-1.png`) | Capitular de párrafos con inicial «U»: lección III («Un jaque…»). Placa visible 232 × 231; márgenes L 12, T 12, R 12, B 13 px | 256 × 256 | WebP con alfa | 23 186 | 22,6 | Disponible e integrado |
| `capitulares/c.webp` | `docs/art-originals/capitulares/capitular-c.png` (original entregado `Inicial C dorada sobre jade esmeralda-3.png`) | Capitular de párrafos con inicial «C»: lección IV («Cuando un peón…»). Placa visible 232 × 230; márgenes L 12, T 13, R 12, B 13 px | 256 × 256 | WebP con alfa | 21 950 | 21,4 | Disponible e integrado |

Integración y accesibilidad: `src/interfaz/academia/Academia.vue` elige la imagen por la
primera letra del primer párrafo de `explicacion` en minúscula (`e`, `u`, `c`);
si un párrafo comenzara por otra letra no pinta imagen y muestra el párrafo
normal, sin inventar capitulares. La imagen flota a la izquierda con 84 px CSS
de ancho (`5.25rem`, unas tres líneas) y el resto del párrafo fluye a su
derecha. Para no duplicar la letra ni partir la palabra en tecnologías de
apoyo, el párrafo original completo va en un `<span class="sr-only">` (clase
global existente de `tema.css`) y tanto `<img>` (`alt=""`) como el texto visible
sin la primera letra llevan `aria-hidden="true"`. La placa es oscura con marco
y letra dorados dentro de su propio arte, por lo que se presenta igual en
tema claro y oscuro; las esquinas transparentes dejan ver el fondo del panel.

Comprobación en render de `jv-56` (`verificacion.md`, sección 34): las
capitulares `e.webp` y `u.webp` se inspeccionaron en capturas reales de
Chromium en claro y oscuro a 1440 px y en móvil a 390 y 320 px, con el párrafo
fluyendo a su derecha y sin halo alrededor de la placa; `c.webp` se comprobó
como fichero WebP con alfa (dimensiones, peso y vista previa sobre claro y
oscuro) y en el DOM y las pruebas de la Lección IV, sin captura individual
guardada. La carga fuera de pantalla de las portadas del índice se corrigió en
la misma revisión retirando `loading="lazy"` y `decoding="async"` y volviendo a
renderizar la captura completa a 390 px con las cuatro portadas pintadas.

#### 2.6.2 Capitulares ilustradas de Academia: ampliación (`jv-61`)

Cuatro placas cuadradas de jade con marco dorado y letra oro (`A`, `L`, `P` y
`D`) servidas byte a byte desde `docs/jade-vi-academia-ampliacion-assets.zip`
como WebP de 256 × 256 px con alfa. Proceden de la hoja original
`originales/capitulares-a-l-p-d.png` (1254 × 1254 px, PNG RGBA), conservada
intacta con SHA-256 idéntico en
`docs/art-originals/capitulares/capitulares-a-l-p-d.png`. Las placas visibles
conservan un ancho normalizado de 232 px y márgenes transparentes medidos sobre
el WebP servido; las alturas varían entre 228 y 230 px para no deformar las
proporciones originales.

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `capitulares/a.webp` | `docs/art-originals/capitulares/capitulares-a-l-p-d.png` (hoja `1254 × 1254` RGBA de `jade-vi-academia-ampliacion-assets.zip`) | Capitular de párrafos con inicial «A»: lección V («Atacar dos objetivos…»). Placa visible 232 × 228; márgenes L 12, T 14, R 12, B 14 px | 256 × 256 | WebP con alfa | 23 320 | 22,8 | Disponible e integrado |
| `capitulares/l.webp` | `docs/art-originals/capitulares/capitulares-a-l-p-d.png` (hoja `1254 × 1254` RGBA de `jade-vi-academia-ampliacion-assets.zip`) | Capitular de párrafos con inicial «L»: lección VI («La clavada limita…»). Placa visible 232 × 229; márgenes L 12, T 13, R 12, B 14 px | 256 × 256 | WebP con alfa | 22 316 | 21,8 | Disponible e integrado |
| `capitulares/p.webp` | `docs/art-originals/capitulares/capitulares-a-l-p-d.png` (hoja `1254 × 1254` RGBA de `jade-vi-academia-ampliacion-assets.zip`) | Capitular de párrafos con inicial «P»: lección VII («Proteger y coordinar…»). Placa visible 232 × 230; márgenes L 12, T 13, R 12, B 13 px | 256 × 256 | WebP con alfa | 22 906 | 22,4 | Disponible e integrado |
| `capitulares/d.webp` | `docs/art-originals/capitulares/capitulares-a-l-p-d.png` (hoja `1254 × 1254` RGBA de `jade-vi-academia-ampliacion-assets.zip`) | Capitular de párrafos con inicial «D»: lección VIII («Defender una posición…»). Placa visible 232 × 229; márgenes L 12, T 13, R 12, B 14 px | 256 × 256 | WebP con alfa | 22 610 | 22,1 | Disponible e integrado |

Integración y accesibilidad: `src/interfaz/academia/Academia.vue` amplía el mapa
`CAPITULARES` con `a`, `l`, `p` y `d` y elige la imagen por la primera letra
del primer párrafo de `explicacion` en minúscula; las lecciones V–VIII
comienzan por «Atacar…», «La clavada…», «Proteger…» y «Defender…». Se mantiene
el mismo tratamiento accesible que en 2.6.1: párrafo original completo en
`<span class="sr-only">`, `<img>` con `alt=""`, texto visible sin la primera
letra y ambos con `aria-hidden="true"`.

### 2.7 Emblema, pie y ornamentos

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `emblema.webp` | `docs/jade-vi-portada-v3-assets.zip` → `assets/emblema.png` (444 × 236 RGB, fondo negro) limpiado por flood-fill desde bordes, banda de borde suave y color desmultiplicado; sin ampliar | Emblema transparente de marca | 442 × 236 | WebP con alfa (VP8X/ALPH) | 55 928 | 54,6 | Disponible e integrado |
| `footer.webp` | `docs/art-originals/source/footer-original.png` | Fuente de los recortes `pie/izquierda.webp` y `pie/derecha.webp`; conservada en `docs/art-originals/footer.webp`, fuera del directorio servido | 1600 × 533 | WebP sin alfa | 148 594 | 145,1 | Fuente no consumida ni desplegada |
| `ornamentos/separador.webp` | `docs/jade-vi-ornamentos-v2.zip` → `ornamentos/separador.png` | Separador ornamental de secciones y del modal de fichas (`ficha-separador`) | 256 × 34 | WebP con alfa | 2 286 | 2,2 | Disponible e integrado |
| `ornamentos/cartela.webp` | `docs/jade-vi-ornamentos-v2.zip` → `ornamentos/cartela.png` | Cartela ornamental; disponible para vistas posteriores | 139 × 58 | WebP con alfa | 3 552 | 3,5 | Disponible y preparado |
| `ornamentos/dragon.webp` | `docs/jade-vi-ornamentos-v2.zip` → `ornamentos/dragon.png` | Motivo de dragón; disponible para vistas posteriores | 108 × 108 | WebP con alfa | 4 010 | 3,9 | Disponible y preparado |
| `ornamentos/borla.webp` | `docs/jade-vi-ornamentos-v2.zip` → `ornamentos/borla.png` | Borla ornamental; disponible para vistas posteriores | 58 × 129 | WebP con alfa | 3 034 | 3,0 | Disponible y preparado |
| `esquina.svg` | Vector local | Esquina ornamental de la vitrina, los paneles de protagonistas y la Biblioteca Imperial | 84 × 84 (`viewBox`) | SVG | 569 | 0,6 | Disponible e integrado |
| `filigrana.svg` | Vector local | Filigrana de nubes | 260 × 96 (`viewBox`) | SVG | 564 | 0,6 | Disponible |
| `celosia.svg` | Vector local | Motivo de celosía de fondo | 72 × 72 (`viewBox`) | SVG | 427 | 0,4 | Disponible e integrado |
| `public/favicon.svg` | Vector local propio | Icono de la aplicación y del manifiesto | 64 × 64 (`viewBox`) | SVG | 1 287 | 1,3 | Disponible e integrado |

Limitaciones: el emblema v3 toca el borde superior y derecho del original; el
margen se aplica por la izquierda y por abajo. `ornamentos/cartela.webp`
conserva un borde superior muy ajustado; `ornamentos/separador.webp` es una
línea horizontal estrecha. Se descartaron otros recortes del paquete por bordes
cortados (sección 4).

### 2.8 Texturas de material

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `texturas/pergamino.webp` | `docs/jade-vi-ornamentos-v2.zip` → `texturas/pergamino.png` | Token `--jv-textura-pergamino`; el alias `--jv-textura-panel` no tiene consumidor en producción. Sin uso visual; preparada para vistas posteriores | 87 × 75 | WebP con alfa | 3 134 | 3,1 | Disponible; sin uso visual |
| `texturas/jade.webp` | `docs/jade-vi-ornamentos-v2.zip` → `texturas/jade.png` | Token `--jv-textura-jade`; textura de panel en tema oscuro | 87 × 75 | WebP con alfa | 4 756 | 4,6 | Disponible e integrado |
| `texturas/madera.webp` | `docs/jade-vi-ornamentos-v2.zip` → `texturas/madera.png` | Token `--jv-textura-madera`; marcos de tablero | 87 × 75 | WebP con alfa | 2 956 | 2,9 | Disponible e integrado |
| `texturas/celosia.webp` | `docs/jade-vi-ornamentos-v2.zip` → `texturas/celosia.png` | Token `--jv-textura-celosia`; barra de navegación | 87 × 75 | WebP con alfa | 4 968 | 4,9 | Disponible e integrado |
| `texturas/ondas.webp` | `docs/jade-vi-ornamentos-v2.zip` → `texturas/ondas.png` | Token `--jv-textura-ondas`; disponible para vistas posteriores | 87 × 75 | WebP con alfa | 5 036 | 4,9 | Disponible y preparada |
| `texturas/bambu.webp` | `docs/jade-vi-ornamentos-v2.zip` → `texturas/bambu.png` | Token `--jv-textura-bambu`; disponible para vistas posteriores | 87 × 75 | WebP con alfa | 4 422 | 4,3 | Disponible y preparada |
| `texturas/cinabrio.webp` | `docs/jade-vi-ornamentos-v2.zip` → `texturas/cinabrio.png` | Token `--jv-textura-cinabrio`; textura del panel de adversarios de la portada (`jv-27`) | 87 × 75 | WebP con alfa | 5 582 | 5,5 | Disponible e integrado |
| `texturas/oro.webp` | `docs/jade-vi-ornamentos-v2.zip` → `texturas/oro.png` | Token `--jv-textura-oro`; disponible para vistas posteriores | 87 × 75 | WebP con alfa | 5 406 | 5,3 | Disponible y preparada |

Limitaciones: los PNG originales miden 87 × 75 px y tienen alfa casi opaco
(246–253); son muestras pequeñas no necesariamente repetibles sin costura. Se
aplican con `background-blend-mode` y tamaños de repetición contenidos; si el
PO desea texturas de fondo más extensas, se solicitarán mosaicos sin costura de
512 × 512 px.

### 2.9 Recursos de portada v3 (`jv-26`)

Los recursos nuevos de la portada y el pie se incorporan sin ampliación y con
la codificación WebP indicada. La escena de portada procede de los originales
aportados por el PO en `docs/art-originals/`; los accesos proceden del paquete
v3, ya sin cartela ni título incrustados; las dos mitades del pie son recortes
de `docs/art-originals/footer.webp`.

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `escenas/portada-v3-dia.webp` | `jade-vi-escenas-dia-noche.zip` → `portada-v3-dia.webp` | Escena diurna de la portada (`--jv-escena-portada`), a ancho completo bajo la navegación | 1983 × 793 | WebP sin alfa | 562 598 | 549,4 | Disponible e integrado |
| `escenas/portada-v3-noche.webp` | `docs/art-originals/portada-v3-noche-original.png` | Escena nocturna de la portada, a ancho completo bajo la navegación | 1983 × 793 | WebP sin alfa (calidad 88) | 394 328 | 385,1 | Disponible e integrado |
| `accesos/jugar.webp` | `docs/jade-vi-portada-v3-assets.zip` → `assets/acceso-jugar.png` | Entrada ilustrada «Jugar» de «Elige tu camino» | 455 × 141 | WebP sin alfa | 23 560 | 23,0 | Disponible e integrado |
| `accesos/academia.webp` | `docs/jade-vi-portada-v3-assets.zip` → `assets/acceso-academia.png` | Entrada ilustrada «Academia» de «Elige tu camino» | 452 × 141 | WebP sin alfa | 32 356 | 31,6 | Disponible e integrado |
| `accesos/progreso.webp` | `docs/jade-vi-portada-v3-assets.zip` → `assets/acceso-progreso.png` | Entrada ilustrada «Progreso» de «Elige tu camino» | 452 × 141 | WebP sin alfa | 32 876 | 32,1 | Disponible e integrado |
| `pie/izquierda.webp` | Recorte x 0–600 de `docs/art-originals/footer.webp` (1600 × 533) | Ilustración lateral izquierda del pie común | 600 × 533 | WebP sin alfa | 77 462 | 75,6 | Disponible e integrado |
| `pie/derecha.webp` | Recorte x 1000–1600 de `docs/art-originals/footer.webp` (1600 × 533) | Ilustración lateral derecha del pie común | 600 × 533 | WebP sin alfa | 73 256 | 71,5 | Disponible e integrado |

Limitaciones: la escena de portada es opaca y la interfaz la integra con
veladuras localizadas y fundido inferior para sostener el texto HTML; el
emblema v3 se documenta en 2.7. `footer.webp` no se carga en la interfaz: el
pie compone las dos mitades con texto HTML central y ornamento.

### 2.10 Materiales de El duelo (`jv-38`)

Recursos seleccionados de `docs/jade-vi-duelo-texturas.zip` (LEEME incluido:
recortes de una hoja generada, resolución nativa web, sin textos de interfaz).
Se procesaron con libvips (sharp) y se sirven en `public/art/jade-vi/duelo/`.
Las casillas se ajustaron para que las vetas resulten discretas y las figuras
oscuras conserven contraste sobre el jade; las piezas, retratos y condecoraciones
siguen siendo los recursos existentes del tablero.

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `duelo/casilla-jade.webp` | `docs/jade-vi-duelo-texturas.zip` → `casilla-jade.png` | Casillas verdes del tablero (patrones SVG con rotaciones, espejos y recortes deterministas) | 224 × 224 | WebP sin alfa | 13 038 | 12,7 | Disponible e integrado |
| `duelo/casilla-marfil.webp` | `docs/jade-vi-duelo-texturas.zip` → `casilla-marfil.png` (recorte 218 × 218 para retirar la franja blanca y dorada derecha) | Casillas claras del tablero | 224 × 224 | WebP sin alfa | 3 910 | 3,8 | Disponible e integrado |
| `duelo/panel-jade.webp` | `docs/jade-vi-duelo-texturas.zip` → `panel-jade.png` | Textura interior de paneles, bandejas, acciones, Crónica y vitrina del desafiante | 160 × 207 | WebP sin alfa | 3 628 | 3,5 | Disponible e integrado |
| `duelo/panel-cinabrio.webp` | `docs/jade-vi-duelo-texturas.zip` → `panel-cinabrio.png` | Textura interior de paneles y bandejas del adversario | 165 × 207 | WebP sin alfa | 4 502 | 4,4 | Disponible e integrado |
| `duelo/barra-turno-jade.webp` | `docs/jade-vi-duelo-texturas.zip` → `barra-turno-jade.png` (fondo exterior retirado por flood-fill, componente principal y recorte al marco) | Marco de la barra de información en turno del desafiante y resultados jade | 437 × 49 | WebP con alfa | 3 984 | 3,9 | Disponible e integrado |
| `duelo/barra-turno-cinabrio.webp` | `docs/jade-vi-duelo-texturas.zip` → `barra-turno-cinabrio.png` (mismo tratamiento) | Marco de la barra de información en turno del adversario y derrota | 464 × 50 | WebP con alfa | 4 364 | 4,3 | Disponible e integrado |
| `duelo/boton-jade.webp` | `docs/jade-vi-duelo-texturas.zip` → `boton-jade.png` (mismo tratamiento) | Botones Sugerir jugada, Deshacer y Otra partida | 405 × 54 | WebP con alfa | 3 988 | 3,9 | Disponible e integrado |
| `duelo/boton-marfil.webp` | `docs/jade-vi-duelo-texturas.zip` → `boton-marfil.png` | Botón Aviso | 403 × 54 | WebP con alfa | 3 828 | 3,7 | Disponible e integrado |
| `duelo/boton-oscuro.webp` | `docs/jade-vi-duelo-texturas.zip` → `boton-oscuro.png` | Botón Nueva partida | 408 × 54 | WebP con alfa | 3 124 | 3,1 | Disponible e integrado |
| `duelo/boton-cinabrio.webp` | `docs/jade-vi-duelo-texturas.zip` → `boton-cinabrio.png` | Botón Abandonar partida | 407 × 54 | WebP con alfa | 3 986 | 3,9 | Disponible e integrado |
| `duelo/esquina-imperial.svg` | Vector local propio inspirado en los motivos de greca de `marco-tablero-referencia.png` y de las bandejas del paquete | Ornamento de esquina de paneles, bandejas, acciones, Crónica, vitrina y las cuatro esquinas del modal de fichas | 72 × 72 (`viewBox`) | SVG | 629 | 0,6 | Disponible e integrado |

Tratamiento: las casillas se escalaron a 224 × 224 px; `casilla-jade` se
aclaró y desaturó (`modulate` 1,7 / 0,70) y se comprimió su contraste
(`linear` 0,78·x + 32) para vetas discretas y contraste de las piezas oscuras;
`casilla-marfil` se recortó, se ajustó (`modulate` 1,01 / 0,80 y `linear`
0,84·x + 30) y se codificó a WebP de calidad 82. Los paneles conservan su
tamaño nativo (WebP de calidad 82). Barras y botones se codificaron con alfa
(WebP de calidad 86 y alfa 100) tras retirar por inundación desde los bordes el
fondo exterior claro, conservar solo el componente conexo principal, recortar
las filas de fleco sueltas y ajustar el marco; se usan como `border-image` con
`fill` (botones `slice` 20 y borde 12 px; barras `slice` 14 y borde 9 px), sin
deformar las esquinas al adaptar la anchura. `marco-tablero-referencia.png`,
`bandeja-capturas.png` y `bandeja-condecoraciones.png` se inspeccionaron como
referencia pero no se sirven: el marco del tablero es el SVG funcional existente
enriquecido con grecas y las bandejas se construyen con las texturas de panel,
borde dorado y `esquina-imperial.svg` para evitar deformaciones y mantener
altura estable en escritorio y móvil.

### 2.11 Emblemas de resumen de portada (`jv-41`, sustituidos en `jv-57`)

Cuatro iconos independientes sin medallón circular del paquete entregado por el
PO `jade-vi-iconos-v2.zip`, que sustituyen en `jv-57` a los medallones
circulares de `jv-41` conservando exactamente las rutas y nombres servidos. El
ZIP incluye directamente los cuatro WebP finales a 256 × 256 px RGBA con alfa
(en `public/art/jade-vi/portada/`), que se copian byte a byte sin recodificar ni
reescalar, y sus cuatro PNG originales de 400 × 400 px RGBA en `originales/`,
que se conservan con SHA-256 idéntico en `docs/art-originals/portada-medallones/`
sustituyendo a los PNG anteriores de 1254 × 1254 px y no se sirven. Los motivos
nuevos son dorados con filete marrón oscuro perimetral, lo que les da contraste
propio en claro y oscuro sin el fondo del medallón. La normalización del paquete
mantiene el lado mayor del recuadro visible en 233–234 px (≈ 91 % del lienzo) y
el centro del recuadro en el 50 % del ancho y del alto (±1 px). Se muestran con
`object-fit: contain`, sin máscara circular, `border-radius` ni recorte CSS, y
sin cambios de CSS en `jv-57` en las tarjetas (`.identidad-medallon` mantiene
`clamp(44px, 4vw, 56px)`). Además, `honors-medallion.webp` se sigue reutilizando
como icono de la cabecera interior de Progreso (`MEDALLON_CABECERA.progreso`,
caja `clamp(56px, 5.4vw, 76px)` y `52px` en ≤ 640 px sin cambios). Desde `jv-58`
también se reutiliza como pictograma de «Progreso» en la navegación principal
(`ICONOS_MENU.progreso`, caja de 24 × 24 px), sin duplicar el fichero. El texto y
las cifras de los paneles siguen siendo HTML accesible.

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `portada/variants-medallion.webp` | `docs/art-originals/portada-medallones/variants-medallion.png` (`jade-vi-iconos-v2.zip` → `originales/`; WebP servido directo del ZIP) | Panel «Variantes» de la portada; torre imperial dorada sin medallón circular | 256 × 256 | WebP con alfa | 21 384 | 20,9 | Disponible e integrado |
| `portada/personalities-medallion.webp` | `docs/art-originals/portada-medallones/personalities-medallion.png` (`jade-vi-iconos-v2.zip` → `originales/`; WebP servido directo del ZIP) | Panel «Personalidades» de la portada; grupo de tres figuras sin medallón circular | 256 × 256 | WebP con alfa | 24 304 | 23,7 | Disponible e integrado |
| `portada/opponents-medallion.webp` | `docs/art-originals/portada-medallones/opponents-medallion.png` (`jade-vi-iconos-v2.zip` → `originales/`; WebP servido directo del ZIP) | Panel «Adversarios» de la portada; espadas cruzadas sin medallón circular | 256 × 256 | WebP con alfa | 23 148 | 22,6 | Disponible e integrado |
| `portada/honors-medallion.webp` | `docs/art-originals/portada-medallones/honors-medallion.png` (`jade-vi-iconos-v2.zip` → `originales/`; WebP servido directo del ZIP) | Panel «Condecoraciones» de la portada, cabecera interior de Progreso y botón «Progreso» de la navegación principal (`jv-58`); medalla con roseta y cintas sin medallón circular | 256 × 256 | WebP con alfa | 23 996 | 23,4 | Disponible e integrado |

Recuadro visible medido sobre los WebP servidos (píxeles con alfa ≥ 32):
`variants` 216 × 234 en (20, 11), `personalities` 234 × 180 en (11, 38),
`opponents` 223 × 234 en (16, 11) y `honors` 188 × 233 en (34, 11); en las
tarjetas se renderizan a 47,3 × 51,2, 51,2 × 39,4, 48,8 × 51,2 y 41,1 × 51 px
respectivamente con caja de 56 px. Limitaciones: los PNG originales de 400 px
quedan fuera de lo servido; los WebP de 256 px se sirven sin recodificación
local. La verificación visual en ambos temas y la aceptación del PO (`jv-57`)
están en la sección 35 de [`verificacion.md`](verificacion.md).

### 2.12 Iconos de los botones del hero (`jv-41`, sustituidos en `jv-57`)

Cuatro iconos independientes sin medallón circular del paquete
`jade-vi-iconos-v2.zip`, que sustituyen en `jv-57` a los iconos circulares de
`jv-41` conservando exactamente las rutas y nombres servidos. El ZIP ya incluye
los cuatro WebP finales a 128 × 128 px RGBA con alfa
(`public/art/jade-vi/portada/botones/`), servidos byte a byte sin recodificar
ni reescalar, y los cuatro PNG originales de 400 × 400 px RGBA (`originales/`)
se conservan con SHA-256 idéntico en
`docs/art-originals/portada-iconos-botones/` sustituyendo a los anteriores de
1254 × 1254 px y no se sirven. Los motivos mantienen lado mayor de 116–117 px
(≈ 91 % del lienzo) y están centrados (centro del recuadro visible en el 50 % de
ancho y alto, ±1 px), con filete oscuro que conserva la legibilidad sobre jade,
marfil, laca y el panel verde de cabecera en ambos temas.

Se muestran con `object-fit: contain`, alineación vertical centrada y sin
máscara circular ni filtros. En `jv-57`, `.hero-boton-icono` en
`src/interfaz/App.vue` pasó de `44 × 44` a `48 × 48 px` y los botones
conservaban `min-height: 76px` y `gap: 0.7rem`; la primera muestra P1 (`jv-65`)
fue rechazada y el hero recupera su diseño con la receta local `.hero-boton`,
sin la base global `.boton`. En el ajuste final del PO, el hero reduce sus
botones a `min-height: 60px`, iconos de `36 × 36 px`, letra de 16 px y 8 px de
separación. Los atributos HTML `width="128"
height="128"` siguen coincidiendo con el WebP nativo. Los mismos ficheros
`configurar.webp` y `academia.webp` se reutilizan en las cabeceras interiores
de Configuración y Academia mediante `MEDALLON_CABECERA` (`arte.ts`), donde
mantienen sin cambios la caja `clamp(56px, 5.4vw, 76px)` (`52px` en ≤ 640 px).
En `jv-58` `jugar.webp`, `academia.webp` y `configurar.webp` se reutilizan
también en los botones «Jugar», «Academia» y «Configuración» de la navegación
principal (`ICONOS_MENU`, caja de 24 × 24 px), sin copiar ni duplicar recursos.
`configurar.webp` se reutiliza además, a 24 px, en los tres botones «Elegir en
Configuración» de las variantes (`App.vue`, `.variante-accion`); los botones
«Elegir personaje» y «Elegir adversario» de los paneles de protagonistas usan
el mismo acabado de laca sin icono. `academia.webp`
y `honors-medallion.webp` se reutilizan, respectivamente, en los botones
«Entrar en la Academia» de la Biblioteca Imperial y «Consultar mi progreso» de
la Vitrina, con el diseño claro del hero y cajas de 24 × 24 px.
`continuar.webp` se reutiliza además en los controles circulares de navegación
de fichas de `FichaPersonaje.vue` (siguiente normal y anterior reflejado
horizontalmente en la imagen). Las etiquetas HTML y las acciones de los botones
no cambian.

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `portada/botones/jugar.webp` | `docs/art-originals/portada-iconos-botones/jugar.png` (`jade-vi-iconos-v2.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Jugar ahora» y botón «Jugar» de la navegación principal (`jv-58`); triángulo dorado sin medallón circular | 128 × 128 | WebP con alfa | 4 912 | 4,8 | Disponible e integrado |
| `portada/botones/academia.webp` | `docs/art-originals/portada-iconos-botones/academia.png` (`jade-vi-iconos-v2.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Entrar en la Academia», cabecera interior de Academia y botón «Academia» de la navegación principal (`jv-58`); libro abierto sin medallón circular | 128 × 128 | WebP con alfa | 6 902 | 6,7 | Disponible e integrado |
| `portada/botones/configurar.webp` | `docs/art-originals/portada-iconos-botones/configurar.png` (`jade-vi-iconos-v2.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Configurar partida», cabecera interior de Configuración y botón «Configuración» de la navegación principal (`jv-58`); engranaje sin medallón circular | 128 × 128 | WebP con alfa | 8 124 | 7,9 | Disponible e integrado |
| `portada/botones/continuar.webp` | `docs/art-originals/portada-iconos-botones/continuar.png` (`jade-vi-iconos-v2.zip` → `originales/`; WebP servido directo del ZIP) | Cartela «Continuar partida» y navegación de fichas (siguiente normal y anterior reflejado en la imagen); flecha hacia la derecha sin medallón circular | 128 × 128 | WebP con alfa | 3 978 | 3,9 | Disponible e integrado |

Recuadro visible medido sobre los WebP servidos (píxeles con alfa ≥ 32):
`jugar` 96 × 117 en (16, 6), `academia` 116 × 86 en (6, 21), `configurar`
116 × 116 en (6, 6) y `continuar` 117 × 79 en (5, 24). En la caja de botón de
48 px se renderizan a 36 × 43,9, 43,5 × 32,3, 43,5 × 43,5 y 43,9 × 29,6 px.
Limitaciones:
al ser iconos sin medallón, los motivos apaisados (libro y flecha) tienen menor
altura visible que el engranaje o el triángulo por proporción natural de su
dibujo. Los PNG originales de 400 px quedan fuera de lo servido. La aceptación
visual del PO de `jv-57` se registró el 2026-12-27 (sección 35 de
[`verificacion.md`](verificacion.md)); la primera muestra P1 (`jv-65`) fue
rechazada y las correcciones quedan pendientes de revisión visual y aceptación.

### 2.13 Iconos de la navegación principal (`jv-58`)

Seis pictogramas ilustrados sin medallón circular del paquete entregado por el PO
`docs/jade-vi-menu-iconos.zip` para la barra de navegación principal. El ZIP ya
incluye los seis WebP finales a 128 × 128 px RGBA con alfa
(`public/art/jade-vi/menu/`), que se sirven byte a byte sin recodificar ni
reescalar, y los seis PNG originales de 400 × 400 px RGBA (`originales/`), que se
conservan con SHA-256 idéntico en `docs/art-originals/menu/` y no se sirven.
Todos los motivos son dorados con filete verde oscuro, del mismo lenguaje gouache
y tinta que los iconos de portada de `jv-57`.

Los otros cuatro destinos de la barra **reutilizan ficheros ya servidos sin
duplicarlos** en `public/` (instrucción expresa del paquete `LEEME.txt`), según el
mapa único `ICONOS_MENU` de `src/interfaz/arte.ts`: «Jugar» →
`portada/botones/jugar.webp`, «Academia» → `portada/botones/academia.webp` (mismo
valor que `MEDALLON_CABECERA.academia`), «Progreso» →
`portada/honors-medallion.webp` (`MEDALLON_CABECERA.progreso`) y «Configuración» →
`portada/botones/configurar.webp` (`MEDALLON_CABECERA.configuracion`). Sus
metadatos y pesos figuran en las secciones 2.11 y 2.12 y no se repiten en tablas
como ficheros distintos.

Los siete `<img>` de la barra (cinco destinos más sonido y apariencia) son
decorativos (`alt=""`, `aria-hidden="true"`), con atributos `width="24"` y
`height="24"` y regla `.icono-menu` de `24 × 24 px` CSS con `object-fit: contain`,
`display: block` y `flex: none` en todos los anchos. Los estados se resuelven por
ruta según la lógica existente sin cambiar acciones ni preferencias:
`sonidoActivo` selecciona `sonido-activo.webp` o `sonido-silenciado.webp` (el
botón conserva `aria-pressed` y `aria-label="Sonido"`) y `apariencia` selecciona
`tema-claro.webp` (`light`), `tema-oscuro.webp` (`dark`) o `tema-automatico.webp`
(`""`, automática del sistema; antes el SVG mostraba siempre el icono de claro en
automática). Los textos de los destinos siguen en HTML (`nav.*`) y `Icono.vue` se
conserva sin cambios para los controles interiores que aún lo consumen.

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `menu/inicio.webp` | `docs/art-originals/menu/inicio.png` (`jade-vi-menu-iconos.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Inicio» de la navegación principal; pabellón imperial dorado con nube | 128 × 128 | WebP con alfa | 7 326 | 7,2 | Disponible e integrado |
| `menu/sonido-activo.webp` | `docs/art-originals/menu/sonido-activo.png` (`jade-vi-menu-iconos.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Sonido» de la navegación cuando el sonido está activo (`aria-pressed="true"`); campana con ondas | 128 × 128 | WebP con alfa | 7 636 | 7,5 | Disponible e integrado |
| `menu/sonido-silenciado.webp` | `docs/art-originals/menu/sonido-silenciado.png` (`jade-vi-menu-iconos.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Sonido» de la navegación cuando el sonido está silenciado (`aria-pressed="false"`); campana con banda cinabrio | 128 × 128 | WebP con alfa | 5 880 | 5,7 | Disponible e integrado |
| `menu/tema-claro.webp` | `docs/art-originals/menu/tema-claro.png` (`jade-vi-menu-iconos.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Cambiar apariencia» cuando `apariencia` es `light`; sol dorado | 128 × 128 | WebP con alfa | 7 006 | 6,8 | Disponible e integrado |
| `menu/tema-oscuro.webp` | `docs/art-originals/menu/tema-oscuro.png` (`jade-vi-menu-iconos.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Cambiar apariencia» cuando `apariencia` es `dark`; luna creciente dorada | 128 × 128 | WebP con alfa | 7 474 | 7,3 | Disponible e integrado |
| `menu/tema-automatico.webp` | `docs/art-originals/menu/tema-automatico.png` (`jade-vi-menu-iconos.zip` → `originales/`; WebP servido directo del ZIP) | Botón «Cambiar apariencia» cuando `apariencia` es `""` (automática); sol y luna partidos | 128 × 128 | WebP con alfa | 7 280 | 7,1 | Disponible e integrado |

Recuadro visible medido sobre los WebP servidos (píxeles con alfa ≥ 32):
`inicio` 117 × 113 en (5, 7), `sonido-activo` 113 × 117 en (7, 6),
`sonido-silenciado` 92 × 116 en (18, 6), `tema-claro` 117 × 116 en (6, 6),
`tema-oscuro` 117 × 116 en (6, 6) y `tema-automatico` 114 × 116 en (7, 6). El lado
mayor es de 113 a 117 px (≈ 88–91 % del lienzo) y el centro del recuadro queda en
el 50 % del ancho y del alto (±0,5 px). En la caja de 24 × 24 px se renderizan a
21,9 × 21,2, 21,2 × 21,9, 17,3 × 21,8, 21,9 × 21,8, 21,9 × 21,8 y 21,4 × 21,8 px
respectivamente. Los cuatro reutilizados, dentro de su misma caja de 24 × 24 px,
tienen recuadros de 96 × 117 (`jugar`, 18,0 × 21,9 px renderizados), 116 × 86
(`academia`, 21,8 × 16,1 px), 116 × 116 (`configurar`, 21,8 × 21,8 px) y 188 × 233
sobre lienzo de 256 px (`honors`, 17,6 × 21,8 px). Los PNG de 400 px quedan fuera
de lo servido. Verificación renderizada en ambos temas y aceptación visual del PO
el 2026-12-27 en la sección 36 de [`verificacion.md`](verificacion.md).

### 2.14 Ilustraciones de fichas de personajes y adversarios

Diez ilustraciones WebP de cuerpo entero, de 1024 × 1536 px con canal alfa
(VP8X/ALPH), entregadas en `docs/jade-vi-fichas-personajes.zip` (material de
entrega local cuyo descarte autorizó el PO; ruta histórica, no parte del
repositorio) bajo
`public/art/jade-vi/fichas-personajes/` y servidas byte a byte en esa misma ruta
y nombre, sin recodificación, reescalado ni recoloreado. Cada fichero se
corresponde con una personalidad de `PERSONAJES_HUMANOS` o un nivel de
`NIVELES_IA` mediante `ILUSTRACION_FICHA_PERSONAJE` e `ILUSTRACION_FICHA_RIVAL`
de `src/interfaz/arte.ts`; los nombres y niveles mostrados proceden de
`textos.ts` y los retratos existentes de `retratos/` no se modifican. El
contenido narrativo legible del paquete estaba en `fichas-personajes.json` y
`HISTORIAS.md` dentro del ZIP, y su copia de entrega
`docs/Jade-VI-Fichas-y-prompt.md` fue descartada por acuerdo del PO; el texto
narrativo vivo y
versionado está en `src/interfaz/textos.ts`, y las ilustraciones vivas en
`public/art/jade-vi/fichas-personajes/*.webp`. Las ilustraciones se muestran una
sola vez y sirven para ambos temas, sin filtros ni recortes
(`object-fit: contain`), y solo se solicitan al abrir la ficha correspondiente.
El modal permite recorrer en circular las cinco fichas del mismo grupo sin
cambiar la selección y precarga como máximo las dos ilustraciones vecinas.

| Fichero | Origen | Correspondencia | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---|---:|---|---:|---:|---|
| `fichas-personajes/estratega.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/estratega.webp` | `PERSONAJES_HUMANOS`: `estratega` (El Estratega) | 1024 × 1536 | WebP con alfa | 267 906 | 261,6 | Disponible e integrado |
| `fichas-personajes/ingeniera.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/ingeniera.webp` | `PERSONAJES_HUMANOS`: `ingeniera` (La Ingeniera) | 1024 × 1536 | WebP con alfa | 313 770 | 306,4 | Disponible e integrado |
| `fichas-personajes/profesor.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/profesor.webp` | `PERSONAJES_HUMANOS`: `profesor` (El Profesor) | 1024 × 1536 | WebP con alfa | 270 376 | 264,0 | Disponible e integrado |
| `fichas-personajes/aristocrata.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/aristocrata.webp` | `PERSONAJES_HUMANOS`: `aristocrata` (La Aristócrata) | 1024 × 1536 | WebP con alfa | 374 192 | 365,4 | Disponible e integrado |
| `fichas-personajes/capitan.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/capitan.webp` | `PERSONAJES_HUMANOS`: `capitan` (El Capitán) | 1024 × 1536 | WebP con alfa | 278 192 | 271,7 | Disponible e integrado |
| `fichas-personajes/aprendiz.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/aprendiz.webp` | `NIVELES_IA`: `principiante` (El Aprendiz) | 1024 × 1536 | WebP con alfa | 265 154 | 258,9 | Disponible e integrado |
| `fichas-personajes/erudito.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/erudito.webp` | `NIVELES_IA`: `facil` (El Erudito) | 1024 × 1536 | WebP con alfa | 291 916 | 285,1 | Disponible e integrado |
| `fichas-personajes/general.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/general.webp` | `NIVELES_IA`: `normal` (El General) | 1024 × 1536 | WebP con alfa | 331 914 | 324,1 | Disponible e integrado |
| `fichas-personajes/emperador.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/emperador.webp` | `NIVELES_IA`: `dificil` (El Emperador) | 1024 × 1536 | WebP con alfa | 423 038 | 413,1 | Disponible e integrado |
| `fichas-personajes/emperatriz.webp` | `docs/jade-vi-fichas-personajes.zip` → `public/art/jade-vi/fichas-personajes/emperatriz.webp` | `NIVELES_IA`: `experto` (La Emperatriz) | 1024 × 1536 | WebP con alfa | 455 468 | 444,8 | Disponible e integrado |

Limitaciones: el paquete de entrega local cuyo descarte autorizó el PO solo
aportó los WebP finales de 1024 × 1536 con alfa, sin PNG originales individuales
ni hoja fuente separada; no se conserva otra versión de los originales fuera del
ZIP en `docs/`. Las diez ilustraciones no se
precargan en el service worker y se descargan al abrir cada ficha, por lo que su
primera visualización requiere red o caché de ejecución previa. La verificación
visual en ambos temas y en móvil y las capturas para el PO quedan pendientes.

### 2.15 Icono de cierre del modal de fichas

El refinamiento imperial del modal de fichas añade un icono ilustrado de cierre
servido en `public/art/jade-vi/cerrar.webp`, byte a byte idéntico al WebP
`docs/cerrar.webp` en la comprobación histórica con `cmp` y SHA-256 (ruta
histórica; descarte autorizado por el PO; sin recodificación, reescalado ni
recoloreado). El PNG original de 400 × 400 px RGBA entregado como
`docs/cerrar.png` se conserva sin modificar y versionado en
`docs/art-originals/fichas-personajes/cerrar.png` y no se sirve. El icono se
muestra en el botón circular de cierre de `FichaPersonaje.vue` como imagen
decorativa (`alt=""`, `aria-hidden="true"`, atributos `width="128"` y
`height="128"` coincidentes con el WebP nativo), dentro de un botón con
`aria-label` «Cerrar ficha de {personaje}», y no se precarga en el service
worker: se solicita al abrir la ficha. El modal reutiliza además
`duelo/esquina-imperial.svg`, `ornamentos/separador.webp` y
`portada/botones/continuar.webp` (controles circulares anterior/siguiente,
normal y reflejado en la imagen) sin copiarlos.

| Fichero | Origen | Uso | Dimensiones | Formato | Peso (bytes) | Peso (KiB) | Estado |
|---|---|---|---:|---|---:|---:|---|
| `cerrar.webp` | `docs/cerrar.webp` (ruta histórica; descarte autorizado por el PO; byte a byte; PNG fuente preservado en `docs/art-originals/fichas-personajes/cerrar.png`) | Icono ilustrado del botón de cierre del diálogo de fichas narrativas | 128 × 128 | WebP con alfa (VP8X/ALPH) | 6 928 | 6,8 | Disponible e integrado |

Limitaciones: el PNG original de 400 × 400 px se conserva como fuente sin
servirse; el render final del icono a 46 × 46 px en el botón y su contraste en
ambos temas no se han validado visualmente en esta entrega.

## 3. Originales conservados fuera del directorio servido

Las hojas fuente y los paquetes entregados por el PO no se sirven desde
`public/`:

- `docs/art-originals/sky-original.png` (2172 × 724, 3 079 091 bytes),
  `docs/art-originals/source/cartela.png` (2172 × 724, 2 761 268 bytes),
  `docs/art-originals/source/footer-original.png` (2172 × 724, 3 001 033
  bytes), `docs/art-originals/source/personajes-sheet.png` (2172 × 724,
  3 084 379 bytes), `docs/art-originals/source/rivales-sheet.png` (2172 × 724,
  2 879 362 bytes) y `docs/art-originals/source/academia-medallas-sheet.png`
  (1774 × 887, 3 199 936 bytes), más los originales de la portada v3
  `docs/art-originals/portada-v3-dia-original.png` y
  `docs/art-originals/portada-v3-noche-original.png` (1983 × 793, 3 250 013
  y 2 898 273 bytes; ver «Original individual en `docs/`»), y los originales de
  la ampliación de Academia `docs/art-originals/academia-ampliacion/academia-*.png`
  y `docs/art-originals/capitulares/capitulares-a-l-p-d.png` (ver sección 2.6,
  2.6.2 y la tabla de originales individuales), y el PNG original del icono de
  cierre `docs/art-originals/fichas-personajes/cerrar.png` (sección 2.15). El
  WebP `docs/cerrar.webp`, cuyo descarte autorizó el PO, fue byte a byte idéntico
  a `public/art/jade-vi/cerrar.webp` en la comprobación histórica; su ruta se cita
  como procedencia y no forma parte del repositorio. El original PNG entregado
  como `docs/cerrar.png` se movió sin modificar y quedó preservado y versionado en
  `docs/art-originals/fichas-personajes/cerrar.png` tras comprobar su SHA-256.
- La tabla documenta los paquetes entregados como fuentes históricas y los
  PNG originales individuales. El destino de cada paquete es el siguiente:

| Original en `docs/` | Peso (bytes) | Contenido y destino | Estado |
|---|---:|---|---|
| `jade-vi-assets-web.zip` | 753 092 | Prototipo vectorial anterior; sin destino en la interfaz | Conservado; no se sirve |
| `jade-vi-paisajes-v2.zip` | 17 133 515 | Cinco paisajes de 1672 × 941; `cabeceras/*.webp` | Conservado; procesado |
| `jade-vi-camara-estrategia-v2.zip` | 5 614 455 | Escena claro/oscuro anterior; se conserva la versión nocturna | Conservado; procesado |
| `jade-vi-biblioteca-imperial-v2.zip` | 5 897 100 | Escena claro/oscuro anterior; se conserva la versión nocturna | Conservado; procesado |
| `jade-vi-sala-honores-v2.zip` | 5 944 310 | Escena claro/oscuro anterior; se conserva la versión nocturna | Conservado; procesado |
| `jade-vi-piezas-v2.zip` | 1 672 745 | Doce piezas RGBA; `piezas/*.webp` normalizadas | Conservado; procesado |
| `jade-vi-personajes-v2.zip` | 3 474 364 | Diez retratos RGBA opacos; `retratos/*.webp` | Conservado; procesado |
| `jade-vi-condecoraciones-v2.zip` | 463 144 | Ocho condecoraciones y sus bloqueadas; `condecoraciones/*.webp` reconstruidas | Conservado; procesado |
| `jade-vi-tratados-v2.zip` | 313 056 | Cuatro portadas de 135 × 250; descartadas | Conservado; no integrado |
| `jade-vi-ornamentos-v2.zip` | 239 141 | Texturas y ornamentos; `texturas/*.webp` y `ornamentos/*.webp` seleccionados | Conservado; procesado parcialmente |
| `jade-vi-portada-v3-assets.zip` | 4 854 142 | Emblema, accesos, hojas de referencia y recortes de portada v3; ver secciones 2.7, 2.9 y 4 | Conservado; procesado parcialmente |
| `jade-vi-duelo-texturas.zip` | 780 506 | Texturas de jade/marfil, paneles, barras, botones, bandejas y marco de referencia; `duelo/*.webp` seleccionados y `duelo/esquina-imperial.svg` propio; ver secciones 2.10 y 4 | Conservado; procesado parcialmente |
| `jade-vi-iconos-v2.zip` (en `docs/`, no versionado) | 1 450 206 | Ocho WebP finales sin medallón circular servidos byte a byte en `portada/` (4) y `portada/botones/` (4), y ocho PNG originales de 400 × 400 px conservados en `docs/art-originals/portada-medallones/` y `docs/art-originals/portada-iconos-botones/`; ver secciones 2.11 y 2.12 | Procesado e integrado en `jv-57` |
| `jade-vi-menu-iconos.zip` (en `docs/`, no versionado) | 1 105 468 | Seis WebP finales de 128 × 128 servidos byte a byte en `menu/`, seis PNG originales de 400 × 400 px conservados en `docs/art-originals/menu/` y `LEEME.txt` con las rutas a reutilizar; ver sección 2.13 | Procesado e integrado en `jv-58` |
| `jade-vi-academia-ampliacion-assets.zip` (en `docs/`, no versionado) | 14 453 232 | Cuatro WebP finales de portada y cuatro de capitulares servidos byte a byte, cuatro PNG originales de portada de 1136 × 1384 px conservados en `docs/art-originals/academia-ampliacion/` y hoja `capitulares-a-l-p-d.png` de 1254 × 1254 px RGBA conservada en `docs/art-originals/capitulares/`; ver secciones 2.6, 2.6.2 y 3 | Procesado e integrado en `jv-61` |
| `jade-vi-escenas-dia-noche.zip` (fuente histórica) | 3 606 875 | Cuatro parejas de escenas WebP; las diurnas sustituyen a las anteriores sin recodificar y las nocturnas coinciden con las ya servidas | Integrado en `jv-62` |
| `jade-vi-fichas-personajes.zip` (ruta histórica; entrega local cuyo descarte autorizó el PO) | 3 272 388 | Diez WebP finales de 1024 × 1536 con alfa servidos byte a byte en `fichas-personajes/`, más `fichas-personajes.json`, `HISTORIAS.md` y `PROMPT-ORQUESTADOR.md` (fuentes legibles y documento de entrega; no se sirven); texto narrativo versionado en `src/interfaz/textos.ts`; ver sección 2.14 | Descartado por acuerdo del PO tras la entrega; procesado e integrado sin recodificar; no forma parte del repositorio |

| Original individual en `docs/` | Dimensiones | Formato | Peso (bytes) | Comprobación | Estado |
|---|---:|---|---:|---|---|
| `Estudio Imperial Chino con Vista al Lago-1.png` | 1672 × 941 | PNG RGB | 2 912 628 | Idéntico a `camara-estrategia-claro.png` | Conservado; no se sirve |
| `Estudio Imperial Chino Bajo la Luna-2.png` | 1672 × 941 | PNG RGB | 2 701 543 | Idéntico a `camara-estrategia-oscuro.png` | Conservado; no se sirve |
| `Biblioteca Imperial China al Amanecer-3.png` | 1672 × 941 | PNG RGB | 3 015 710 | Idéntico a `biblioteca-imperial-claro.png` | Conservado; no se sirve |
| `Biblioteca China bajo la luna llena-4.png` | 1672 × 941 | PNG RGB | 2 881 098 | Idéntico a `biblioteca-imperial-oscuro.png` | Conservado; no se sirve |
| `Salón Imperial Chino de Jade y Oro-5.png` | 1672 × 941 | PNG RGB | 3 064 185 | Idéntico a `sala-honores-claro.png` | Conservado; no se sirve |
| `Salón Imperial de Honores en Jade y Oro-6.png` | 1672 × 941 | PNG RGB | 2 879 861 | Idéntico a `sala-honores-oscuro.png` | Conservado; no se sirve |
| `Piezas de ajedrez de jade y oro-1.png` | 2172 × 724 | PNG RGB | 1 955 273 | Lámina fuente sobre fondo blanco, misma escala nativa que el ZIP | Conservado; no se sirve |
| `Catálogo Imperial de JADE VI 6×6-2.png` | 1671 × 941 | PNG RGBA | 3 576 856 | Lámina de catálogo con etiquetas | Conservado; no se sirve |
| `art-originals/portada-v3-dia-original.png` | 1983 × 793 | PNG RGB | 3 250 013 | Original diurno de la portada v3 anterior a la pareja día-noche | Conservado |
| `art-originals/portada-v3-noche-original.png` | 1983 × 793 | PNG RGB | 2 898 273 | Original nocturno de la portada v3; `escenas/portada-v3-noche.webp` | Conservado; procesado |
| `art-originals/capitulares/capitular-e.png` | 1254 × 1254 | PNG RGBA | 2 676 023 | Original entregado `Inicial E en jade imperial-2.png` (SHA-256 `d47ef2ee…` idéntico antes y tras mover a `art-originals/`); origen de `capitulares/e.webp` | Conservado; procesado |
| `art-originals/capitulares/capitular-u.png` | 1254 × 1254 | PNG RGBA | 2 398 615 | Original entregado `Inicial U en jade imperial y oro-1.png` (SHA-256 `2916acaa…` idéntico antes y tras mover); origen de `capitulares/u.webp` | Conservado; procesado |
| `art-originals/capitulares/capitular-c.png` | 1254 × 1254 | PNG RGBA | 2 476 029 | Original entregado `Inicial C dorada sobre jade esmeralda-3.png` (SHA-256 `99b5174a…` idéntico antes y tras mover); origen de `capitulares/c.webp` | Conservado; procesado |
| `art-originals/portada-medallones/variants-medallion.png` | 400 × 400 | PNG RGBA | 183 855 | Original `originales/variants-medallion.png` de `jade-vi-iconos-v2.zip` (SHA-256 `4471f8da…` idéntico al del ZIP); origen de `portada/variants-medallion.webp` | Conservado; no se sirve |
| `art-originals/portada-medallones/personalities-medallion.png` | 400 × 400 | PNG RGBA | 172 496 | Original `originales/personalities-medallion.png` de `jade-vi-iconos-v2.zip` (SHA-256 `08f20ebc…` idéntico al del ZIP); origen de `portada/personalities-medallion.webp` | Conservado; no se sirve |
| `art-originals/portada-medallones/opponents-medallion.png` | 400 × 400 | PNG RGBA | 158 547 | Original `originales/opponents-medallion.png` de `jade-vi-iconos-v2.zip` (SHA-256 `69805fcb…` idéntico al del ZIP); origen de `portada/opponents-medallion.webp` | Conservado; no se sirve |
| `art-originals/portada-medallones/honors-medallion.png` | 400 × 400 | PNG RGBA | 189 154 | Original `originales/honors-medallion.png` de `jade-vi-iconos-v2.zip` (SHA-256 `5b3c8320…` idéntico al del ZIP); origen de `portada/honors-medallion.webp` | Conservado; no se sirve |
| `art-originals/portada-iconos-botones/jugar.png` | 400 × 400 | PNG RGBA | 133 474 | Original `originales/jugar.png` de `jade-vi-iconos-v2.zip` (SHA-256 `283d101d…` idéntico al del ZIP); origen de `portada/botones/jugar.webp` | Conservado; no se sirve |
| `art-originals/portada-iconos-botones/academia.png` | 400 × 400 | PNG RGBA | 194 627 | Original `originales/academia.png` de `jade-vi-iconos-v2.zip` (SHA-256 `37db5f14…` idéntico al del ZIP); origen de `portada/botones/academia.webp` | Conservado; no se sirve |
| `art-originals/portada-iconos-botones/configurar.png` | 400 × 400 | PNG RGBA | 193 454 | Original `originales/configurar.png` de `jade-vi-iconos-v2.zip` (SHA-256 `d21e20a6…` idéntico al del ZIP); origen de `portada/botones/configurar.webp` | Conservado; no se sirve |
| `art-originals/portada-iconos-botones/continuar.png` | 400 × 400 | PNG RGBA | 107 165 | Original `originales/continuar.png` de `jade-vi-iconos-v2.zip` (SHA-256 `bf5c5dd7…` idéntico al del ZIP); origen de `portada/botones/continuar.webp` | Conservado; no se sirve |
| `art-originals/menu/inicio.png` | 400 × 400 | PNG RGBA | 190 960 | Original `originales/inicio.png` de `jade-vi-menu-iconos.zip` (SHA-256 `ac57421c…` idéntico al del ZIP); origen de `menu/inicio.webp` | Conservado; no se sirve |
| `art-originals/menu/sonido-activo.png` | 400 × 400 | PNG RGBA | 189 764 | Original `originales/sonido-activo.png` de `jade-vi-menu-iconos.zip` (SHA-256 `26469410…` idéntico al del ZIP); origen de `menu/sonido-activo.webp` | Conservado; no se sirve |
| `art-originals/menu/sonido-silenciado.png` | 400 × 400 | PNG RGBA | 147 982 | Original `originales/sonido-silenciado.png` de `jade-vi-menu-iconos.zip` (SHA-256 `f4d271e3…` idéntico al del ZIP); origen de `menu/sonido-silenciado.webp` | Conservado; no se sirve |
| `art-originals/menu/tema-claro.png` | 400 × 400 | PNG RGBA | 173 281 | Original `originales/tema-claro.png` de `jade-vi-menu-iconos.zip` (SHA-256 `7ff5e820…` idéntico al del ZIP); origen de `menu/tema-claro.webp` | Conservado; no se sirve |
| `art-originals/menu/tema-oscuro.png` | 400 × 400 | PNG RGBA | 181 531 | Original `originales/tema-oscuro.png` de `jade-vi-menu-iconos.zip` (SHA-256 `4f2bdaa1…` idéntico al del ZIP); origen de `menu/tema-oscuro.webp` | Conservado; no se sirve |
| `art-originals/menu/tema-automatico.png` | 400 × 400 | PNG RGBA | 177 099 | Original `originales/tema-automatico.png` de `jade-vi-menu-iconos.zip` (SHA-256 `8f307e83…` idéntico al del ZIP); origen de `menu/tema-automatico.webp` | Conservado; no se sirve |
| `art-originals/academia-ampliacion/academia-ataque-doble.png` | 1136 × 1384 | PNG RGB | 2 852 248 | Original `originales/academia-ataque-doble.png` de `jade-vi-academia-ampliacion-assets.zip` (SHA-256 `d465788e…` idéntico al del ZIP); origen de `academia-ataque-doble.webp` | Conservado; no se sirve |
| `art-originals/academia-ampliacion/academia-clavadas-y-enfiladas.png` | 1136 × 1384 | PNG RGB | 2 839 433 | Original `originales/academia-clavadas-y-enfiladas.png` de `jade-vi-academia-ampliacion-assets.zip` (SHA-256 `f7ecb941…` idéntico al del ZIP); origen de `academia-clavadas-y-enfiladas.webp` | Conservado; no se sirve |
| `art-originals/academia-ampliacion/academia-estructura-de-peones.png` | 1136 × 1384 | PNG RGB | 2 931 289 | Original `originales/academia-estructura-de-peones.png` de `jade-vi-academia-ampliacion-assets.zip` (SHA-256 `67b642ab…` idéntico al del ZIP); origen de `academia-estructura-de-peones.webp` | Conservado; no se sirve |
| `art-originals/academia-ampliacion/academia-defensa-y-contraataque.png` | 1136 × 1384 | PNG RGB | 3 109 731 | Original `originales/academia-defensa-y-contraataque.png` de `jade-vi-academia-ampliacion-assets.zip` (SHA-256 `4478a801…` idéntico al del ZIP); origen de `academia-defensa-y-contraataque.webp` | Conservado; no se sirve |
| `art-originals/capitulares/capitulares-a-l-p-d.png` | 1254 × 1254 | PNG RGBA | 2 330 630 | Hoja original `originales/capitulares-a-l-p-d.png` de `jade-vi-academia-ampliacion-assets.zip` (SHA-256 `70e22604…` idéntico al del ZIP); origen de `capitulares/{a,l,p,d}.webp` | Conservado; no se sirve |
| `art-originals/fichas-personajes/cerrar.png` | 400 × 400 | PNG RGBA | 158 793 | Original entregado `docs/cerrar.png`, conservado sin modificar (SHA-256 idéntico antes y tras mover a `art-originals/fichas-personajes/`); origen de `cerrar.webp` | Conservado; no se sirve |

Comprobación de duplicados: los seis PNG individuales de escenas son
byte a byte idénticos a los PNG de sus ZIP (mismo SHA-256); el PNG de piezas
es una lámina RGB sobre fondo blanco de 2172 × 724 con la misma resolución
nativa que los recortes transparentes del ZIP de piezas; el catálogo es una
lámina de catálogo con etiquetas, 1671 × 941, que no se usa como recurso de
interfaz.

## 4. Recursos descartados y solicitudes

### 4.1 Descartados

| Recurso | Origen | Motivo | Decisión |
|---|---|---|---|
| Paquete de medallones v1 completo (`*-medallion.svg`, PNG de 512 × 512 y `vista-previa.png`) | `docs/jade-vi-portada-cuatro-bloques-assets.zip` | Sustituido por el paquete v2 de 1254 × 1254 (sección 2.11) | Descartado; no se sirve ni se conserva |
| Iconos con medallón circular de `jv-41` (los ocho WebP anteriores y los PNG de 1254 × 1254 de `portada-medallones` y `portada-iconos-botones`) | `jade-vi-portada-cuatro-bloques-assets-v2.zip` y `jade-vi-portada-iconos-botones.zip` | Sustituidos en `jv-57` por los iconos sin medallón circular de `jade-vi-iconos-v2.zip` en las mismas rutas | Sustituidos; los ficheros servidos anteriores ya no están activos y los PNG previos se reemplazaron en `docs/art-originals/` (recuperables en el historial de Git) |
| `LEEME.txt` (v2) | `docs/jade-vi-portada-cuatro-bloques-assets-v2.zip` | Nota de entrega del paquete de medallones; los PNG originales se conservan en `docs/art-originals/portada-medallones/` | No se sirve |
| `LEEME.txt` | `docs/jade-vi-portada-iconos-botones.zip` | Nota de entrega de los iconos de botones; los PNG originales se conservan en `docs/art-originals/portada-iconos-botones/` | No se sirve |
| `LEEME.txt` (menú) | `docs/jade-vi-menu-iconos.zip` | Nota de entrega con las rutas de los cuatro iconos a reutilizar y la regla de estados de sonido y apariencia; los PNG originales se conservan en `docs/art-originals/menu/` | No se sirve |
| `fundamentos.png`, `planes.png`, `tactica.png`, `finales.png` | `docs/jade-vi-tratados-v2.zip` | 135 × 250 px, RGBA con alfa casi opaco; menor resolución y detalle que las portadas existentes de 480 × 581 px, que conservan la identidad temática | Se conservan las cuatro portadas actuales |
| `ornamentos/esquina-superior.png` | `docs/jade-vi-ornamentos-v2.zip` | Recorte con borde derecho e inferior cortados (63 × 62 px) | Descartado; se mantiene `esquina.svg` |
| `ornamentos/loto.png` | `docs/jade-vi-ornamentos-v2.zip` | Recorte cortado en los bordes superior y derecho (105 × 48 px) | Descartado |
| `ornamentos/nube.png` | `docs/jade-vi-ornamentos-v2.zip` | Recorte cortado en los bordes superior, izquierdo y derecho (77 × 46 px) | Descartado |
| `Piezas de ajedrez de jade y oro-1.png` | PNG individual en `docs/` | Lámina RGB sobre fondo blanco sin transparencia, misma escala nativa que los recortes del ZIP | No se sirve; se usa el ZIP de piezas transparente |
| `Catálogo Imperial de JADE VI 6×6-2.png` | PNG individual en `docs/` | Lámina de catálogo con etiquetas y muchos recursos juntos; no es un recurso de interfaz | No se sirve; queda como original de consulta |
| `paisaje-01.png` a `paisaje-05.png` | `docs/jade-vi-portada-v3-assets.zip` → `assets/` | Recortes de 302 × 102, 283 × 102, 292 × 102, 285 × 102 y 304 × 102 px; menor resolución que los cinco paisajes v2 de 1672 × 941 conservados | Descartados; se mantienen las `cabeceras/` v2 |
| `footer.png` | `docs/jade-vi-portada-v3-assets.zip` → `assets/footer.png` | 855 × 171 px con texto incrustado y menor resolución que `footer.webp` (1600 × 533); el pie se compone con ilustraciones laterales y texto HTML | Descartado; no se sirve |
| `ornamentos.png`, `texturas.png`, `iconos.png`, `botones-referencia.png`, `marcos-referencia.png` | `docs/jade-vi-portada-v3-assets.zip` → `assets/` | Hojas de referencia visual (333 × 176, 261 × 176, 496 × 109, 515 × 108 y 444 × 108 px); no son recursos de interfaz | Descartados como referencias; no se sirven |
| `hero-claro.png`, `hero-oscuro.png` | `docs/jade-vi-portada-v3-assets.zip` → `assets/` | Recortes de 524 × 239 y 530 × 239 px; sustituidos por los originales de 1983 × 793 aportados en `docs/art-originals/` | Descartados; no se sirven |
| `marco-tablero-referencia.png` | `docs/jade-vi-duelo-texturas.zip` | 280 × 262 px con marco exterior pintado; el LEEME indica que es referencia y no sustituye el tablero funcional | No se sirve; inspira las grecas SVG del marco de `TableroAjedrez.vue` |
| `bandeja-capturas.png`, `bandeja-condecoraciones.png` | `docs/jade-vi-duelo-texturas.zip` | 541 × 103 y 587 × 105 px con paisaje integrado y fondo exterior; las proporciones de las bandejas del duelo cambian entre escritorio y móvil y su uso directo deformaría el ornamento o recortaría el paisaje | No se sirven; se usan como referencia de material y esquinas para bandejas y vitrina con textura de panel y CSS/SVG |
| `fichas-personajes.json`, `HISTORIAS.md` | `docs/jade-vi-fichas-personajes.zip` (ruta histórica; descarte autorizado por el PO) | Contenido narrativo legible de las diez fichas (título, subtítulo, historia, cita e imagen); el texto vivo está en `src/interfaz/textos.ts` y la composición en `src/interfaz/fichas.ts` | No se sirven; fuente de entrega descartada por acuerdo del PO; ruta histórica |
| `PROMPT-ORQUESTADOR.md` | `docs/jade-vi-fichas-personajes.zip` (ruta histórica; descarte autorizado por el PO) | Documento de encargo de la entrega; sin destino en la interfaz | No se sirve; fuente de entrega descartada por acuerdo del PO; ruta histórica |
| `docs/Jade-VI-Fichas-y-prompt.md` | Ruta histórica; descarte autorizado por el PO | Copia legible del contenido narrativo y del encargo; el texto vivo está en `src/interfaz/textos.ts` | No se sirve; descartado por acuerdo del PO; no forma parte del repositorio |

### 4.2 Correcciones de recortes y limitaciones

- **Condecoraciones**: se reconstruyeron las dieciséis imágenes a 128 × 128 px
  con anillo común, campo y motivo original (sección 2.5). Los recortes
  originales de `en-racha` y `maestro-maquina` no contenían anillo ni placa; el
  resto tenía bordes recortados. Si el PO desea conservar el trazado exacto de
  cada anillo original, se solicitan los recortes completos sin recorte:
  ocho conseguidas y ocho bloqueadas, 320 × 330 px por celda, PNG RGBA con
  transparencia real, medallón completo con margen transparente de 8 px y sin
  escalado artificial.
- **Ornamentos**: `cartela.webp`, `dragon.webp`, `borla.webp` y
  `separador.webp` se conservan; los tres recortes cortados se descartaron. Si
  el PO necesita `loto`, `nube` o `esquina-superior`, se solicitan completos y
  sin cortes, en PNG RGBA o WebP con alfa, con al menos 8 px de margen
  transparente: `loto` 105 × 48 px (proporción ≈ 2,2:1), `nube` 77 × 46 px
  (≈ 1,7:1) y `esquina-superior` 63 × 62 px (≈ 1:1), o sus originales a doble
  resolución.
- **Texturas**: las ocho muestras de 87 × 75 px son pequeñas; si se usan como
  fondos extensos, se solicitan mosaicos sin costura de 512 × 512 px en WebP
  opaco o PNG. Las texturas de `jv-38` no son necesariamente repetibles sin
  costura (LEEME del paquete); se usan con patrones de casilla ajustados a la
  rejilla y repetición contenida en paneles y bandejas.
- **Recursos v3**: el README del paquete advierte de que los recortes no son
  originales independientes de alta resolución. Si el PO necesita los emblemas,
  accesos, escena de portada o pie a mayor resolución para impresión o pantallas
  de alta densidad, se solicitan los originales a esa resolución sin reescalado
  artificial.

## 5. Límites

- Las dimensiones y pesos son mediciones de fichero, no del render final en
  navegador.
- La sustitución se comprobó técnicamente en navegador Chromium a 320, 390,
  768 y 1440 px en temas claro y oscuro, sin desbordamiento horizontal, sin
  errores de consola y con las imágenes cargadas; el refinamiento transversal
  (`jv-23`) volvió a comprobar la carga de los recursos servidos y el contraste
  de texto sobre el arte en `verificacion.md` (sección 21). El refinamiento
  artístico v3 (`jv-26`) se verificó en Chromium headless a 1440, 1024, 768,
  390 y 320 px en ambos temas, sin desbordamiento ni imágenes rotas
  (`verificacion.md`, secciones 22 y 25); El duelo (`jv-38`) se verificó a
  1440, 1024, 768, 390 y 320 px en ambos temas, con los nuevos materiales
  cargados sin errores (`verificacion.md`, sección 27); la sustitución de los
  ocho iconos sin medallón circular (`jv-57`) se verificó en Chromium headless
  a 320, 390, 768 y 1440 px en claro y oscuro sin desbordamiento horizontal,
  sin errores de consola y con las ocho imágenes cargadas (`verificacion.md`,
  sección 35), con aceptación visual del PO el 2026-12-27; el refinamiento de la
  navegación principal (`jv-58`) se verificó en Chromium real por CDP a 320,
  390, 640, 760, 761, 768, 800, 840, 900, 960, 961, 980, 1024 y 1440 px en claro y
  oscuro sin desbordamiento horizontal, sin solapes, con las siete imágenes de la
  barra cargadas y sin errores de consola (`verificacion.md`, sección 36), con
  aceptación visual del PO el 2026-12-27. La ampliación de la Academia
  (`jv-61`) se verificó con la puerta técnica y las pruebas del motor
  registradas en `verificacion.md`, sección 39; el PO la revisó en su navegador
  sobre el servidor local y dio su visto bueno el 2026-12-28 tras pedir que
  Inicio mostrara las ocho portadas en dos filas de cuatro columnas sin leyenda
  bajo cada imagen. Las diez ilustraciones de `fichas-personajes/` se midieron
  como ficheros (dimensiones, alfa, peso y SHA-256 idéntico al del ZIP de
  entrega local desechable), pero la verificación visual propia
  en ambos temas y en móvil queda pendiente. El icono de cierre `cerrar.webp` se
  comprobó como fichero (128 × 128, alfa, peso y byte a byte idéntico a
  `docs/cerrar.webp` en la comprobación histórica; ruta histórica) y su
  PNG original de 400 × 400 se conserva sin modificar y versionado en
  `docs/art-originals/fichas-personajes/cerrar.png`; la validación visual del
  icono, de las esquinas, del distintivo, de la cita, de las texturas y de la
  transición en ambos temas no se declara completa. El PO autorizó descartar los
  materiales de entrega locales de esta tarea:
  `docs/jade-vi-fichas-personajes.zip`, `docs/Jade-VI-Fichas-y-prompt.md`,
  `docs/cerrar.webp` (idéntico al servido) y `docs/Perfil de la Emperatriz Jade
  VI.png`; no forman parte del repositorio y sus rutas se citan como procedencia
  histórica. Lo versionado es el texto en `src/interfaz/textos.ts`, las WebP en
  `public/` y el PNG de cierre en
  `docs/art-originals/fichas-personajes/cerrar.png`.
- La primera muestra P1 (`jv-65`) fue rechazada por el PO. No añade ni sustituye
  recursos: `texturas/pergamino.webp` permanece **disponible sin uso visual**
  (`--jv-textura-panel` sin consumidor en producción) y `continuar.webp` se
  reutiliza en la navegación de fichas. El catálogo local conserva 134 recursos,
  125 en uso y 9 sin uso visual; la precarga PWA permanece en `jade-vi-v16`.
  La revisión visual y la aceptación del PO quedan pendientes.
- El paquete `docs/jade-vi-assets-web.zip` es el prototipo vectorial de la
  entrega anterior; sus SVG provisionales ya no se sirven.
- El inventario cubre todo el arte servido por la interfaz; no se referencia
  arte ajeno.
