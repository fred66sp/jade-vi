# Plan de evaluación de variantes de Jade VI

Plan experimental de Jade VI para evaluar las tres variantes (`imperial`,
`caballeria`, `los-alamos`), aceptado por el PO el 2026-12-24. Este documento no
ejecuta la evaluación ni contiene resultados.

## 1. Objetivo y principio

Obtener evidencia reproducible sobre apertura, equilibrio, duración, finales y
rendimiento de cada variante bajo condiciones comparables.

Principio: no se declara que una variante esté equilibrada sin evidencia
experimental. Este plan no afirma equilibrio ni superioridad de ninguna
variante.

El plan es progresivo y proporcional. No se convierte en un requisito costoso de
ejecución para cada cambio de código: las series completas se ejecutan cuando el
criterio de ampliación prefijado o el PO lo justifiquen, no en cada cambio.

## 2. Fases de evaluación

La evaluación se organiza en tres fases crecientes:

| Fase | Partidas por variante y nivel | Propósito | Uso de los resultados |
|---|---:|---|---|
| Exploratoria | 20 | Detectar problemas de ejecución, legalidad y coste; estimar tiempos. | Diagnóstico y ajuste del diseño; no permite afirmar equilibrio ni superioridad. |
| Inicial | 100 | Estimación preliminar con intervalos amplios y detección de anomalías. | Evidencia descriptiva; no es confirmatoria por sí sola. |
| Ampliada | 1000 o más cuando lo justifique la precisión estadística requerida | Estimación con precisión suficiente para conclusiones confirmatorias. | Evaluación confirmatoria con criterio prefijado. |

- La fase exploratoria sirve para detectar problemas y estimar costes, no para
  afirmar equilibrio.
- La fase inicial es exploratoria en cuanto a sus conclusiones; si se usa para
  decidir una ampliación, esa decisión debe seguir el criterio prefijado.
- La fase ampliada es la única confirmatoria y solo se ejecuta cuando el
  criterio de ampliación prefijado lo justifica o cuando el PO lo decide. No es
  un requisito de cada cambio de código.
- **Criterio de ampliación prefijado.** Antes de ejecutar una serie se registra
  por escrito la fase, el número de partidas, las métricas y el criterio de
  ampliación. Criterio por defecto: pasar a la fase ampliada cuando el
  semiancho del intervalo de confianza del 95 % (Wilson) de la tasa de victorias
  de blancas supere 3 puntos porcentuales, o cuando se necesite una precisión
  predefinida para comparar variantes. El criterio no se cambia después de
  observar los resultados. El PO puede fijar otro criterio antes de la serie.
- En el informe se distingue explícitamente el carácter exploratorio
  (diagnóstico, estimación de costes, sin afirmaciones de equilibrio) del
  confirmatorio (fase ampliada con criterio prefijado).

## 3. Diseño experimental reproducible

El plan se ejecuta cuando el motor (tarea del tablero jv-6) y la IA (tarea del
tablero jv-7) estén implementados y validados.

Registro y control de condiciones:

- **Versión fija del motor y de la IA.** Cada serie registra la versión o
  referencia de código de ambos y no mezcla versiones en una misma serie.
- **Configuración y niveles.** Se especifican para cada serie las variantes, los
  niveles de dificultad y los parámetros de IA evaluados.
- **Semillas reproducibles.** Todo azar se inyecta mediante semillas
  registradas; una misma semilla y configuración reproduce la partida.
- **Diversidad efectiva de aperturas.** No basta con repetir la misma semilla.
  Cada serie usa semillas distintas o un muestreo predefinido de aperturas o
  jugadas iniciales; la diversidad se mide y se informa (jugadas iniciales
  distintas y su distribución). Las semillas usadas y la política de diversidad
  se registran antes de la serie.
- **Emparejamiento de colores.** Cada apertura se juega con blancas y negras
  por la misma IA o entre las IAs comparadas, según el diseño de la serie.
- **Presupuesto comparable.** Las comparaciones usan el mismo presupuesto de
  tiempo o de nodos por jugada y nivel, y el mismo entorno de ejecución.
- **Registro de versión y entorno.** Se registran la versión del motor, la
  versión de la IA, la configuración, las semillas y el entorno de ejecución.
- **Preinscripción.** Las métricas, la fase y el tamaño de muestra se fijan
  antes de ejecutar las partidas; el criterio de ampliación se fija antes de la
  serie.
- **Sin selección de partidas.** No se descartan partidas por su resultado ni se
  eligen subconjuntos después de observar los datos.
- **Repeticiones deterministas.** No se contabilizan como observaciones
  independientes las repeticiones idénticas de partidas deterministas: si dos
  partidas con la misma configuración, semilla y condiciones producen la misma
  secuencia, son una sola observación y se detectan y reportan como tales.
- **Dependencia de partidas emparejadas.** Las partidas emparejadas (por
  ejemplo, la misma apertura o semilla con colores intercambiados) son
  estadísticamente dependientes; los intervalos y contrastes deben tener en
  cuenta esa dependencia (análisis por pares o modelo adecuado) y no tratarlas
  como muestras independientes.

## 4. Apertura

Qué medir en la fase inicial de la partida:

- jugadas legales iniciales y distribución empírica de primeras jugadas;
- número de primeras jugadas distintas y variedad por nivel;
- profundidad y anchura del árbol de apertura explorado;
- entropía o factor de ramificación efectivo;
- tasa de repetición de posiciones de apertura y de partidas idénticas;
- cumplimiento de la legalidad inicial: 8 jugadas legales en `imperial`, 9 en
  `caballeria` y 10 en `los-alamos` para cada bando;
- verificación de la diversidad efectiva de aperturas declarada en el diseño.

## 5. Equilibrio

Qué medir y cómo comunicarlo:

- tasas de victoria de blancas, de negras y de tablas, con intervalos de
  confianza (por ejemplo, intervalo de Wilson al 95 %);
- ventaja de la primera jugada;
- comparación por pares entre variantes en las mismas condiciones, con análisis
  que considere el emparejamiento de colores y las dependencias;
- tamaño de muestra según la fase del punto 2: 20 partidas exploratorias, 100
  iniciales y 1000 o más en la fase ampliada cuando el criterio prefijado lo
  justifique;
- evaluación y reporte de la dependencia estadística de las partidas
  emparejadas.

La ausencia de diferencia significativa no prueba equivalencia entre variantes.
Las fases exploratoria e inicial no permiten afirmar equilibrio.

## 6. Duración

Qué medir:

- distribución de medios movimientos por partida: mediana, media, percentiles e
  histograma;
- proporción de partidas terminadas por cada motivo: `jaque_mate`, `ahogado`,
  `triple_repeticion`, `cien_medios_movimientos`, `posicion_muerta`,
  `abandono`;
- duración hasta el primer jaque y hasta la primera captura, si se mide;
- comparación entre variantes y niveles.

## 7. Finales

Qué medir:

- material restante al terminar;
- tipos de final por piezas;
- número de promociones;
- frecuencia de finales teóricos;
- detección de posiciones muertas y precisión de los motivos de tablas;
- partidas con pocas piezas y su desenlace.

## 8. Rendimiento

Qué medir:

- nodos por segundo;
- tiempo por jugada: mediana, p95 y máximo;
- cumplimiento de los presupuestos de tiempo y de nodos por nivel;
- tasa de cancelaciones y respuestas obsoletas descartadas;
- consumo de memoria, si se mide;
- ausencia de jugadas ilegales y de bloqueos de la interfaz (Web Worker);
- comparación entre variantes y niveles.

La medición de rendimiento se hace en las series de evaluación y en
comprobaciones acotadas cuando se justifique; no es un requisito costoso para
cada cambio de código.

## 9. Análisis y comunicación

- Métricas por variante y globales, con intervalos de confianza y tamaño de
  muestra.
- Datos crudos o resumen reproducible que permita repetir el cálculo.
- Los informes distinguen el hecho medido de la interpretación y la fase
  exploratoria de la confirmatoria.
- Está prohibido afirmar equilibrio o superioridad sin muestra e intervalos.
- Los límites conocidos se declaran en el informe.
- Si se cambia el motor o la IA, se repite la evaluación con la nueva versión o
  se declara que la evidencia corresponde a la versión anterior.
- Las repeticiones idénticas de partidas deterministas no se cuentan como
  observaciones independientes y la dependencia de partidas emparejadas se
  declara en el análisis.

### 9.1 Formato de informe breve

| Variante | Nivel | Fase | Partidas únicas | Victorias blancas (IC 95 %) | Victorias negras (IC 95 %) | Tablas (IC 95 %) | Motivos de terminación | Mediana de medios movimientos | Nodos/s (mediana) | Tiempo por jugada p95 | Conclusión con evidencia |
|---|---|---|---:|---|---|---|---|---|---|---|---|
| `imperial` | — | — | — | — | — | — | — | — | — | — | — |
| `caballeria` | — | — | — | — | — | — | — | — | — | — | — |
| `los-alamos` | — | — | — | — | — | — | — | — | — | — | — |

Las celdas se completan solo con datos de una serie ejecutada; el formato no
anticipa resultados.

## 10. Referencias

- Reglas y catálogo de variantes: [`rules-and-variants.md`](rules-and-variants.md).
