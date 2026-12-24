# Verificación de Jade VI

Estado de verificación honesto de Jade VI. Fecha de este estado: 2026-12-24.
Entorno: Linux, Node v26.13.1, npm 11.20.0.

## 1. Estado general

- La documentación de producto y diseño está consolidada en esta fase (`jv-4`):
  [`rules-and-variants.md`](rules-and-variants.md),
  [`variant-evaluation-plan.md`](variant-evaluation-plan.md),
  [`dead-position-study.md`](dead-position-study.md), [`PRD.md`](PRD.md),
  [`DESIGN.md`](DESIGN.md), [`motor.md`](motor.md), [`ia.md`](ia.md) y
  [`accesibilidad.md`](accesibilidad.md).
- El motor puro de ajedrez 6×6 está implementado y verificado en `jv-6` en
  `src/motor/` (`index.ts`, `tipos.ts`, `catalogo.ts`, `posicion.ts`,
  `ataques.ts`, `reglas.ts`).
- La IA, el dominio, la persistencia, la progresión, la Academia y la interfaz
  de Jade VI siguen pendientes y corresponden a `jv-7` a `jv-9`. El código
  heredado del resto de capas es Connect IV: sus consumidores solo cambiaron la
  importación a `src/motor/heredado/`, separación transitoria hasta que se
  sustituyan esas capas.
- Que la puerta esté en verde acredita el motor y la guarda de arquitectura de
  `jv-6`, no el producto completo ni las capas pendientes.

## 2. Línea base de la puerta en la base heredada

Ejecutada desde la raíz del proyecto el 2026-12-24 sobre el código heredado
antes de `jv-6`. Estos resultados describen la base heredada, no pruebas de Jade
VI:

| Comando | Resultado observado |
|---|---|
| `npm run typecheck` | sin errores, salida 0 |
| `npm test` | 16 ficheros y 228 pruebas en verde, salida 0 |
| `npm run lint` | 0 errores, 45 avisos, salida 0 |
| `npm run build` | correcto, 74 módulos transformados, salida 0 |
| `node docs/evidence/dead-position-6x6.mjs` | en verde, salida 0; todas las comprobaciones coinciden con [`dead-position-study.md`](dead-position-study.md) |

El script de evidencia es material documental del estudio de posición muerta; no
es una prueba del motor de Jade VI ni forma parte del motor de producción.

## 3. Verificación del motor (`jv-6`)

Ejecutada desde la raíz del proyecto el 2026-12-24 sobre el motor implementado.
Resultados observados:

| Comando | Resultado observado |
|---|---|
| `npm run typecheck` | sin errores, salida 0 |
| `npm test` | 19 ficheros y 291 pruebas en verde, salida 0 |
| `npm run lint` | 0 errores, 45 avisos y 2 avisos informativos preexistentes, salida 0; ninguno en el motor nuevo ni en la guarda |
| `npm run build` | correcto, 74 módulos transformados, salida 0 |
| `node docs/evidence/dead-position-6x6.mjs` | en verde, salida 0; todas las comprobaciones OK |
| `node docs/evidence/perft-6x6.mjs` | en verde, salida 0; script independiente sin importar `src/` |

Composición de las pruebas respecto a la línea base de 228:

- 60 pruebas nuevas del motor en `src/motor/jade.test.ts` (48),
  `src/motor/partidas.test.ts` (9) y `src/motor/perft.test.ts` (3);
- 3 comprobaciones nuevas de guarda de arquitectura en
  `src/arquitectura.test.ts` (ahora 6);
- las 18 pruebas del motor heredado en `src/motor/heredado/` y el resto de
  suites heredadas siguen pasando.

La prueba Vitest de perft compara con los literales del script independiente.
Con profundidad 4, los resultados observados de `node
docs/evidence/perft-6x6.mjs` son:

| Variante | d1 | d2 | d3 | d4 |
|---|---:|---:|---:|---:|
| `imperial` | 8 | 64 | 668 | 7022 |
| `caballeria` | 9 | 81 | 921 | 10557 |
| `los-alamos` | 10 | 100 | 1212 | 14332 |

Cobertura del motor:

- CA-01 a CA-18 en la parte que corresponde al motor: catálogo y posiciones
  iniciales, conteos de jugadas, movimiento y captura, ausencia de enroque,
  avance doble y captura al paso, promoción, legalidad y ataque FIDE 3.1.3,
  jaque mate y ahogado, triple repetición, 100 medios movimientos, posición
  muerta conservadora, precedencia y motivos, inmutabilidad terminal, abandono,
  inmutabilidad de variante, pureza y arquitectura.
- CA-16: catálogo y derivación en el motor; previsualizaciones en la interfaz
  pendientes de `jv-9`.
- CA-18: primer turno de las blancas en el motor; elección de color en dominio
  e interfaz, pendiente de `jv-8` y `jv-9`.
- CA-19: el motor aporta serialización, clave de posición, registro de
  apariciones y validación de estado; la persistencia efectiva corresponde a
  `jv-8`. CA-19 no se declara satisfecho.
- CA-20: el motor aporta el contrato de movimientos legales y promociones; la
  IA corresponde a `jv-7`. CA-20 no se declara satisfecho.

Las pruebas de partidas completas recorren las tres variantes con las semillas
1, 42 y 2026, hasta 60 plies, comprobando invariantes: un rey por bando, reyes
no adyacentes, bando que movió sin jaque, alternancia de turnos, no captura del
rey, sin peones sin promocionar en la última fila, promociones del catálogo,
variante constante, terminal inmutable y estados anteriores intactos. La guarda
de arquitectura comprueba que el motor nuevo solo importa módulos relativos del
propio motor, no importa `heredado`, no usa APIs de navegador, reloj, red ni
azar global, y que las variantes solo aparecen como datos del catálogo.

Límites de esta verificación:

- la posición muerta es conservadora y solo declara las combinaciones sin peones
  demostradas en [`dead-position-study.md`](dead-position-study.md); no detecta
  posiciones muertas posicionales no probadas ni hace búsqueda general de
  alcanzabilidad;
- las pruebas nuevas no cubren consumidores futuros ni sustituyen la verificación
  de IA, dominio, persistencia o interfaz;
- no se ha ejecutado verificación visual, de accesibilidad ni offline de la
  interfaz de Jade VI;
- queda pendiente la aceptación del PO de `jv-6`.

## 4. Verificación documental de esta fase

Comprobaciones de documentación ejecutadas en esta fase:

- existencia de los documentos activos de Jade VI y de sus enlaces relativos;
- ausencia de referencias heredadas en la documentación activa de Jade VI;
- presencia de las tres variantes con identificadores y posiciones iniciales
  exactas (`imperial`, `caballeria`, `los-alamos`);
- presencia del reglamento común RJ-01 a RJ-20 y de los criterios CA-01 a CA-20
  en la fuente normativa, y referencia a ellos desde los contratos;
- coherencia de enlaces entre `rules-and-variants.md`,
  `variant-evaluation-plan.md`, `dead-position-study.md`, `motor.md`, `ia.md`,
  `accesibilidad.md`, `verificacion.md`, `PRD.md` y `DESIGN.md`.

Esta verificación documental no acredita comportamiento implementado.

## 5. Plan de verificación de la IA

Cuando se implemente la IA en `jv-7`:

- legalidad de todas las jugadas propuestas en partidas completas de las tres
  variantes;
- elección de promoción autorizada y rechazo de piezas no autorizadas;
- jaque mate inmediato cuando corresponde;
- presupuestos de nodos y tiempo;
- determinismo con semilla inyectada y ausencia de mutación del estado;
- cancelación y descarte de respuestas obsoletas en Web Worker;
- diferencias de comportamiento observable entre los cinco niveles;
- evaluación experimental según [`variant-evaluation-plan.md`](variant-evaluation-plan.md),
  con fases progresivas y sin afirmar equilibrio sin evidencia.

## 6. Plan de verificación de dominio, persistencia, progresión y Academia

Cuando se implementen en `jv-8` y tareas asociadas:

- dominio: turnos, legalidad a través del motor, resultado y motivo de
  terminación, abandono, terminal inmutable y variante inmutable;
- persistencia: claves propias con prefijo `jade-vi.` (instantánea,
  preferencias, historial y logros), validación por forma, descarte aislado de
  registros corruptos o incompatibles, y reanudación que conserva variante,
  disposición, bando a mover, contador de medios movimientos, registro de
  apariciones o su reconstrucción determinista, resultado, motivo y versión del
  formato;
- progresión y Academia: estadísticas globales y por variante, ejercicios y
  logros coherentes con la variante y con el ajedrez 6×6;
- ausencia de mezcla con los datos de la base heredada.

## 7. Plan de verificación de interfaz

Cuando exista la interfaz de Jade VI (`jv-9` y rondas de verificación):

- comprobación en Chromium con Playwright;
- ambos temas aprobados (claro y oscuro);
- anchos de 1440, 1024, 768, 390 y 320 px;
- `prefers-reduced-motion` y sonido desactivado;
- navegación completa por teclado, foco visible, tablero de 36 casillas,
  promoción y diálogos;
- medición de contraste AA;
- PWA offline y funcionamiento sin red;
- accesibilidad según [`accesibilidad.md`](accesibilidad.md).

## 8. Lo que no está verificado

- El motor puro 6×6 está implementado y verificado en la parte de CA-01 a CA-18
  indicada en la sección 3; CA-19 y CA-20 no están satisfechos.
- No existen implementaciones ni pruebas de la IA, el dominio, la persistencia,
  la progresión, la Academia ni la interfaz de Jade VI.
- No se ha realizado verificación visual, de accesibilidad ni offline de la
  interfaz de Jade VI.
- La verificación documental no mide el contraste, el comportamiento ni el
  rendimiento del producto pendiente.
- Los resultados de la base heredada no se trasladan como evidencia de Jade VI,
  salvo que sus suites siguen pasando como no regresión de la puerta.

## 9. Referencias

- Reglamento y catálogo: [`rules-and-variants.md`](rules-and-variants.md).
- Plan de evaluación: [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Estudio de posición muerta: [`dead-position-study.md`](dead-position-study.md)
  y [`evidence/dead-position-6x6.mjs`](evidence/dead-position-6x6.mjs).
- Evidencia de perft: [`evidence/perft-6x6.mjs`](evidence/perft-6x6.mjs).
- Motor: [`motor.md`](motor.md). IA: [`ia.md`](ia.md).
- Accesibilidad: [`accesibilidad.md`](accesibilidad.md).
- Producto y diseño: [`PRD.md`](PRD.md) y [`DESIGN.md`](DESIGN.md).
