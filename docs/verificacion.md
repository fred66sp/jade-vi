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
- La implementación de Jade VI todavía no ha comenzado: corresponde a las
  tareas `jv-6` a `jv-9`.
- El código actual del repositorio es la base heredada. Que su puerta de
  verificación esté en verde no acredita ninguna funcionalidad de Jade VI ni
  sustituye a las pruebas futuras del motor, la IA, el dominio, la persistencia,
  la Academia o la interfaz de Jade VI.

## 2. Línea base de la puerta en la base heredada

Ejecutada desde la raíz del proyecto el 2026-12-24 sobre el código heredado.
Estos resultados describen la base heredada, no pruebas de Jade VI:

| Comando | Resultado observado |
|---|---|
| `npm run typecheck` | sin errores, salida 0 |
| `npm test` | 16 ficheros y 228 pruebas en verde, salida 0 |
| `npm run lint` | 0 errores, 45 avisos, salida 0 |
| `npm run build` | correcto, 74 módulos transformados, salida 0 |
| `node docs/evidence/dead-position-6x6.mjs` | en verde, salida 0; todas las comprobaciones coinciden con [`dead-position-study.md`](dead-position-study.md) |

El script de evidencia es material documental del estudio de posición muerta; no
es una prueba del motor de Jade VI ni forma parte del motor de producción.

## 3. Verificación documental de esta fase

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

## 4. Plan de verificación del motor

Cuando se implemente el motor en `jv-6`:

- pruebas sin navegador de los criterios CA-01 a CA-20 de
  [`rules-and-variants.md`](rules-and-variants.md);
- catálogo, posiciones iniciales exactas y conteo de jugadas legales iniciales
  en las tres variantes;
- generación de movimientos y capturas, ausencia de enroque, avance doble y
  captura al paso, ataque FIDE 3.1.3 y promoción restringida;
- jaque, jaque mate, ahogado, triple repetición, contador de 100 medios
  movimientos, posición muerta con alcance conservador, abandono, inmutabilidad
  terminal e inmutabilidad de variante;
- serialización y validación de entradas externas;
- guarda de arquitectura que comprueba que el motor no importa Vue, DOM, SVG,
  persistencia, reloj, red ni servicios externos y que no muta sus entradas.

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

- Ninguna funcionalidad de Jade VI está implementada ni verificada.
- No existen pruebas de motor, IA, dominio, persistencia, progresión, Academia
  ni interfaz de Jade VI.
- No se ha realizado verificación visual, de accesibilidad ni offline de la
  interfaz de Jade VI.
- La verificación documental de esta fase no mide el contraste, el
  comportamiento ni el rendimiento del producto futuro.
- Los resultados de la base heredada no se trasladan como evidencia de Jade VI.

## 9. Referencias

- Reglamento y catálogo: [`rules-and-variants.md`](rules-and-variants.md).
- Plan de evaluación: [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Estudio de posición muerta: [`dead-position-study.md`](dead-position-study.md).
- Motor: [`motor.md`](motor.md). IA: [`ia.md`](ia.md).
- Accesibilidad: [`accesibilidad.md`](accesibilidad.md).
- Producto y diseño: [`PRD.md`](PRD.md) y [`DESIGN.md`](DESIGN.md).
