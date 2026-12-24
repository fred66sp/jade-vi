# IA rival de Jade VI

Contrato de diseño de la IA rival de Jade VI. **No es documentación de código
implementado**: la IA todavía no ha comenzado y corresponde a la tarea `jv-7`;
el motor puro de ajedrez 6×6 ya está implementado en `jv-6` en `src/motor/`. El
código actual de `src/ia/` pertenece a la base heredada y no es la IA de Jade
VI.

La IA consume el mismo motor puro de ajedrez 6×6 descrito en
[`motor.md`](motor.md) y cumple el reglamento y el catálogo de
[`rules-and-variants.md`](rules-and-variants.md).

## 1. Principio

- La IA es local: no usa LLM, modelos externos, red ni servicios de terceros.
- Propone únicamente jugadas legales según el motor, para la variante de la
  partida. No genera ni modifica reglas.
- Elige una pieza de promoción autorizada por la variante cuando la jugada lo
  exige (`Q`, `R`, `B`, `N` en `imperial` y `caballeria`; `Q`, `R`, `N` en
  `los-alamos`).
- No modifica el estado que recibe.
- Su comportamiento es determinista con el azar inyectado.
- El nivel `experto` no se declara invencible.

## 2. Niveles y comportamiento observable

Cinco niveles con comportamiento observable diferenciado:

| Nivel | Comportamiento observable |
|---|---|
| `principiante` | Comete errores visibles; puede dejar pasar tácticas inmediatas. |
| `facil` | A veces falla; no siempre ve la mejor jugada. |
| `normal` | No regala tácticas elementales. |
| `dificil` | Castiga descuidos con más profundidad de búsqueda. |
| `experto` | Búsqueda más profunda con profundización iterativa y mayor presupuesto; puede seguir siendo derrotado. |

Los parámetros concretos de profundidad, azar, umbrales de error y presupuestos
de nodos y tiempo no están fijados en este contrato: se fijan y se miden en
`jv-7` y con el plan experimental de
[`variant-evaluation-plan.md`](variant-evaluation-plan.md). El diseño debe
permitir que los cinco niveles se diferencien por comportamiento observable y
no solo por etiqueta.

## 3. Garantías G1–G5

| ID | Garantía | Cumplimiento previsto |
|---|---|---|
| G1 | La jugada devuelta es siempre legal según el motor. | La IA consulta la generación legal del motor y valida la jugada antes de devolverla; nunca propone una jugada ilegal. |
| G2 | Elige una promoción autorizada por la variante y juega el jaque mate inmediato cuando corresponde. | La promoción se toma del catálogo de la variante; si existe una jugada de jaque mate inmediato, la búsqueda la reconoce y la devuelve, salvo error explícito configurado en el nivel que corresponda. |
| G3 | Respeta el presupuesto de nodos y de tiempo. | La búsqueda comprueba el presupuesto de nodos en cada nodo y el reloj de forma acotada; al agotarse devuelve la mejor jugada disponible dentro del presupuesto. |
| G4 | Cancela pronto y descarta respuestas obsoletas. | La señal de cancelación se comprueba durante la búsqueda; una respuesta de una petición anterior o cancelada se descarta y no se aplica a la partida. |
| G5 | Es determinista con el azar inyectado. | Toda la aleatoriedad entra por una fuente de azar inyectada; el desempate entre jugadas de igual valor es determinista. |

## 4. Algoritmo previsto

La implementación prevista en `jv-7` sigue este diseño:

- **Negamax con poda alfa-beta** sobre el árbol de jugadas legales del motor.
- **Evaluación** basada en material, posición y seguridad del rey, y movilidad.
- **Ordenación de movimientos** para mejorar la poda (jugadas tácticas y
  capturas primero, con desempate determinista).
- **Profundización iterativa**, con presupuesto de nodos y de tiempo, en los
  niveles que la requieran y especialmente en `experto`.
- **Decisiones tácticas previas**: jaque mate inmediato y bloqueo de amenazas
  inmediatas cuando el nivel lo permita.
- **Desempate determinista** y azar limitado a la fuente inyectada.

La búsqueda se apoya siempre en el motor para enumerar jugadas legales y
detectar jaque, jaque mate, ahogado y terminación; la evaluación heurística no
sustituye al motor.

## 5. Ejecución en Web Worker y respuestas obsoletas

- El cálculo se ejecuta en un Web Worker para no bloquear el hilo de la
  interfaz.
- La interfaz envía al Worker la petición con la identificación de la petición,
  el estado de la partida y el nivel.
- Un gestor de peticiones asigna un identificador creciente a cada petición,
  cancela la anterior al pedir una nueva, termina la fuente de cálculo y aplica
  únicamente la respuesta cuyo identificador coincide con la petición pendiente.
- Las respuestas tardías de una petición cancelada se descartan y no modifican
  la partida.
- La ausencia de Worker disponible se trata como respuesta no disponible sin
  romper la interfaz.

## 6. Medición y evaluación

La evaluación de la IA sigue el plan reproducible de
[`variant-evaluation-plan.md`](variant-evaluation-plan.md):

- fases progresivas de 20, 100 y 1000 partidas por variante y nivel;
- semillas reproducibles y diversidad efectiva de aperturas;
- emparejamiento de colores y presupuesto comparable;
- distinción explícita entre fase exploratoria y fase confirmatoria;
- sin afirmar equilibrio ni superioridad de ninguna variante o nivel sin muestra
  e intervalos de confianza.

Las métricas de evaluación incluyen apertura, equilibrio, duración, finales y
rendimiento (nodos por segundo, tiempo por jugada, cumplimiento de presupuestos,
cancelaciones y respuestas descartadas).

## 7. Límites conocidos

- Ningún nivel es invencible; `experto` es una búsqueda acotada por
  profundidad y presupuesto, no un solucionador perfecto.
- El presupuesto de nodos y tiempo puede impedir ver secuencias más profundas;
  al agotarse se conserva la mejor jugada encontrada.
- La evaluación es heurística y no sustituye al motor de reglas.
- No hay libro de aperturas ni tabla de finales.
- Los parámetros concretos de cada nivel están pendientes de fijación y medición
  en `jv-7`; este documento no declara valores ni resultados.

## 8. Pruebas previstas

Cuando exista la implementación (`jv-7`), la batería prevista incluye:

- legalidad de las jugadas propuestas en partidas completas de las tres
  variantes;
- elección de promoción autorizada y rechazo de piezas no autorizadas;
- jaque mate inmediato cuando corresponde;
- determinismo con semilla inyectada y ausencia de mutación del estado;
- respeto de presupuestos de nodos y tiempo;
- cancelación y descarte de respuestas obsoletas;
- diferencias de comportamiento observable entre niveles.

Estas pruebas no se han ejecutado todavía y no se presentan como resultados.

## 9. Referencias

- Reglamento y catálogo: [`rules-and-variants.md`](rules-and-variants.md).
- Contrato del motor: [`motor.md`](motor.md).
- Plan experimental: [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Estudio de posición muerta: [`dead-position-study.md`](dead-position-study.md).
