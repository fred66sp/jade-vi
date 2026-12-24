# Estudio de posición muerta en Jade VI (6×6)

Evidencia reproducible del estudio de finales asociado a **RJ-17** de
[`docs/rules-and-variants.md`](rules-and-variants.md). El procedimiento es
material de evidencia: no forma parte del motor de producción.

## 1. Definición y alcance aceptado

La definición teórica de **posición muerta** es la de RJ-17: aquella en la que
ningún bando puede alcanzar un jaque mate mediante ninguna secuencia de
movimientos legales.

El PO aceptó un alcance conservador para su detección en Jade VI: correcto pero
incompleto. El motor solo declara tablas por posición muerta cuando existe
evidencia suficiente (una prueba exhaustiva) de que ningún bando puede alcanzar
el jaque mate. No se exige una búsqueda exhaustiva general del grafo de
alcanzabilidad ni soluciones de coste desproporcionado; cuando no hay prueba, no
se declara la posición muerta y no se presenta una heurística como detección
exhaustiva.

Este estudio aporta una parte de esa evidencia: qué combinaciones materiales sin
peones no admiten ninguna posición legal de jaque mate en 6×6 y cuáles sí
admiten alguna.

## 2. Procedimiento

El procedimiento está implementado en
[`docs/evidence/dead-position-6x6.mjs`](evidence/dead-position-6x6.mjs), sin
dependencias externas, y se ejecuta con:

```bash
node docs/evidence/dead-position-6x6.mjs
```

Pasos del procedimiento:

1. Tablero de 6×6 casillas (archivos `a`–`f`, rangos `1`–`6`).
2. Se consideran solo posiciones sin peones. Las piezas blancas atacan y las
   negras defienden; el bando a mover en la posición de jaque mate es el negro.
3. Se enumeran de forma exhaustiva las colocaciones de las piezas en casillas
   distintas. Para reducir el coste se fija el rey negro en un representante de
   cada órbita del grupo de simetría D4 del tablero 6×6 (seis representantes que
   cubren las 36 casillas); las piezas restantes se colocan en las 36 casillas y
   se rompe la simetría de piezas idénticas (dos caballos o dos alfiles) fijando
   su orden.
4. Una colocación es una **posición legal de jaque mate** si:
   - el rey blanco no está atacado por las piezas negras (posición legal: el
     bando atacante no puede estar en jaque);
   - el rey negro está atacado por al menos una pieza blanca;
   - las negras no tienen ninguna jugada legal: se generan todos sus movimientos
     (incluido el de su rey y las capturas de piezas blancas) y se rechaza
     cualquier jugada que deje al rey negro atacado. El rey nunca se captura.
5. Los ataques se calculan según la interpretación normativa confirmada por el
   PO (FIDE 3.1.3): una pieza ataca las casillas que podría capturar según su
   movimiento, aunque esté clavada o aunque moverla dejara a su propio rey en
   jaque. Los reyes atacan las casillas adyacentes.
6. La existencia de una posición legal de jaque mate para una combinación
   material demuestra que esa combinación no es material muerta por sí sola. La
   ausencia de cualquier posición de jaque mate demuestra que, con esa
   combinación material y sin peones, ninguna posición puede alcanzar el mate.

## 3. Resultados

Se ejecutó el procedimiento en Node sobre el tablero 6×6. Todas las
comprobaciones del script responden `OK` y el script termina con código 0.

### 3.1 Combinaciones sin ninguna posición de jaque mate

No existe ninguna posición legal de jaque mate para:

| Combinación material | Resultado |
|---|---|
| `K` vs `K` | sin posición de jaque mate |
| `K+B` vs `K` | sin posición de jaque mate |
| `K+N` vs `K` | sin posición de jaque mate |
| `K+B` vs `K+B` con los dos alfiles en casillas del mismo color | sin posición de jaque mate |
| `K+B+B` vs `K` con los dos alfiles del mismo color | sin posición de jaque mate |

Estas combinaciones (sin peones) son material muerto para cualquier posición: no
existe secuencia legal que llegue a jaque mate. Coinciden con parte de la lista
clásica de material insuficiente del ajedrez 8×8, pero el estudio las verifica
en 6×6.

### 3.2 Combinaciones con alguna posición de jaque mate

Sí existe al menos una posición legal de jaque mate para:

| Combinación material | Ejemplo (bando negro a mover) |
|---|---|
| `K+R` vs `K` | `6/6/6/R5/6/k1K3 b` |
| `K+Q` vs `K` | `6/6/6/6/6/kQK3 b` |
| `K+B+N` vs `K` | `6/6/6/6/2N3/kBK3 b` |
| `K+N+N` vs `K` | `6/6/6/2N3/2N3/k1K3 b` |
| `K+B+B` vs `K` con alfiles de distinto color | `6/6/6/6/1B4/kBK3 b` |
| `K+B` vs `K+B` con alfiles de distinto color | `6/6/6/K5/1B4/kb4 b` |
| `K+N` vs `K+N` | `6/6/6/1K4/2N3/kn4 b` |
| `K+N` vs `K+B` | `6/6/6/KN4/6/kb4 b` |
| `K+B` vs `K+N` | `6/6/6/1K4/1B4/kn4 b` |

La notación de posición es la de `docs/rules-and-variants.md` (§2.2), con el
sufijo ` b` para indicar que mueven las negras. Los ejemplos son una salida del
script y pueden variar de forma determinista si se cambia el orden de
enumeración, sin cambiar el resultado de existencia.

Consecuencias para la detección:

- `K+N+N` vs `K` **no** es material muerta en 6×6: existe una posición de mate.
  Una heurística que la declare tablas por material sería incorrecta.
- `K+B` vs `K+B` con alfiles de distinto color tampoco es material muerta.
- Las piezas defensoras pueden bloquear casillas de escape y habilitar el mate
  (por ejemplo, el caballo negro en `K+N` vs `K+N` o el alfil negro en `K+B` vs
  `K+B` de distinto color).
- La lista de material muerto solo puede usarse como prueba de posición muerta
  cuando la combinación completa de material de la posición coincida con una de
  las combinaciones sin mate demostradas (sin peones); añadir piezas defensoras
  puede habilitar el mate.

## 4. Límites del estudio

- El estudio prueba **existencia o inexistencia de posiciones de jaque mate** para
  una combinación material; no prueba que una posición concreta pueda alcanzar o
  no alguna de esas posiciones de mate (alcanzabilidad). Una posición con material
  que admite mate en abstracto puede ser muerta por su disposición concreta.
- No se han enumerado posiciones con peones. Con peones no se puede declarar
  posición muerta por heurística de material: la promoción puede permitir el
  mate. Existen además posiciones muertas posicionales con material inmovilizado
  cuya detección exige prueba sobre la posición concreta.
- El procedimiento no se incorpora al motor de producción. El motor puede
  incorporar las pruebas materiales sin mate como reglas de sonoridad y añadir
  las pruebas posicionales que implemente, siempre con el mismo contrato: solo
  declarar posición muerta cuando exista evidencia suficiente.
- El juego tiene estado finito (el número de piezas nunca aumenta; las
  promociones conservan el número), pero la búsqueda exhaustiva general del grafo
  de alcanzabilidad es inabordable en el navegador y no se exige.
