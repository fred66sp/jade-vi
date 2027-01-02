# Jade VI portable para Windows 11

## Compilar y distribuir

Desde la raíz del proyecto en WSL, con Node.js 26, npm, Go 1.27.3 o posterior,
Python 3 y las bibliotecas de renderizado de iconos `librsvg`, Cairo y GLib:

```bash
npm ci
bash desktop/build.sh
```

En Ubuntu WSL, los paquetes de sistema son `python3`, `librsvg2-2`,
`libcairo2` y `libglib2.0-0t64` (`libglib2.0-0` en versiones anteriores).
El lockfile admite también Node.js 22.22.2 o posterior de la rama 22 y
24.15.0 o posterior de la rama 24; la ronda se ejecutó con Node.js 26.
La primera compilación puede necesitar acceso a los registros de dependencias.
No se necesita la CLI de Wails ni un compilador C para Windows.

El script compila y valida el frontend, genera los recursos nativos con
`go-winres` v0.3.3 y enlaza `desktop/bin/Jade-VI.exe` con `GOOS=windows`,
`GOARCH=amd64`, `CGO_ENABLED=0`, el tag `production` y `-H=windowsgui`. El
icono deriva del [favicon de Jade VI](../public/favicon.svg) y el manifiesto
declara DPI por monitor v2.

Copia solo `Jade-VI.exe` a Windows 11 AMD64 y ejecútalo. Instala Microsoft
Edge WebView2 Runtime antes de empezar cualquier prueba sin conexión. No
hacen falta Node.js, Go, un instalador del juego ni recursos al lado del
ejecutable. No se incluyen firma digital ni actualizaciones automáticas.

## Qué comparte con la web

Wails **v3.2.0** es la versión fijada en `desktop/go.mod`. Su API ofrece
recursos embebidos, estado inicial maximizado y una ruta explícita para el
perfil WebView2.
`go:embed` incluye el build Vue completo y Wails lo sirve a WebView2 desde
`http://wails.localhost`, sin un servidor TCP independiente, Vite ni `file://`.

`npm run build:desktop` compila con base `/` en `desktop/dist/` y omite el
registro del service worker. `rutaPublica` sigue usando `BASE_URL`. Netlify
conserva la base `/` y GitHub Pages `/jade-vi/`; ambos conservan el registro
del service worker. El contenedor no aporta lógica de juego.

El contenedor configura una instancia única con la API `SingleInstance` de
Wails y el identificador propio `net.jadevi.jade-vi`. Un segundo lanzamiento
dirige el foco a la ventana existente en lugar de abrir otra instancia.
La compilación cruzada y las pruebas portables no sustituyen la comprobación
de este comportamiento en Windows.

## Datos y portabilidad

El perfil WebView2 está en `%LOCALAPPDATA%\JadeVI`. El juego usa las
[mismas claves `jade-vi.*` en `localStorage`](domain.md) para preferencias,
instantánea, historial y logros. Mover el ejecutable no cambia los datos de
esa cuenta de Windows. El perfil no viaja con el ejecutable y no se migra
desde los navegadores. Si se produce un error de Wails, consulta
`jade-vi.log` en el perfil si se pudo escribir.

## Evidencia de esta compilación

- **Wails v3.2.0 en WSL.** Con Wails v3.2.0 fijado en `desktop/go.mod`,
  `bash desktop/build.sh` generó `desktop/bin/Jade-VI.exe` y validó icono,
  manifiesto y `desktop/dist`; pasaron `GOOS=windows GOARCH=amd64
  CGO_ENABLED=0 go vet .` (sin salida), `go test profile.go profile_test.go
  sizing.go sizing_test.go` (`ok`), `go mod verify` (`all modules verified`)
  y la puerta web: `npm test` (450 de 450), `npm run typecheck`,
  `npm run lint`, `npm run build` y
  `npx --no-install vite build --base=/jade-vi/`. El ejecutable de Windows no
  se ha ejecutado desde Linux. Los recorridos en Windows, promoción, muestra de
  rendimiento y aceptación del PO de abajo corresponden al binario compilado con
  Wails v3.0.0-beta.26; la lista de aceptación en Windows 11 con WebView2 queda
  pendiente de repetirse con v3.2.0.
- **WSL.** Con Node.js 26.13.1, npm 11.20.0 y Go 1.27.3 pasaron `npm test`,
  `npm run typecheck`, `npm run lint`, `npm run build`,
  `npx --no-install vite build --base=/jade-vi/` y `npm run build:desktop`.
  El contraste de las tres salidas comprobó las bases, rutas de arte y fuentes,
  CSS, worker y registro del service worker. La puerta de escritorio también
  rechazó una URL externa en CSS y un worker ausente en copias de prueba.
  `go vet` para Windows, el formato Go y las pruebas de perfil y tamaño
  inicial también pasaron; el binario de pruebas Go se ejecutó en Windows.
- **Binario.** `bash desktop/build.sh` generó un PE32+ AMD64 de subsistema
  Windows GUI, con el icono y el manifiesto integrados. Tamaño observado con
  Wails v3.2.0: **26,73 MiB** (28.033.024 B).
- **Windows real.** UI Automation ejecutó ese `.exe` en Windows 11 Pro
  (build 26300) con WebView2 159.0.4402.78, sin archivos junto al ejecutable y
  con un `%LOCALAPPDATA%` aislado y vacío. Comprobó título, arranque
  maximizado, restauración, redimensionado, minimización y cierre; respuesta
  de la IA en los cinco niveles; las tres variantes; una partida contra la IA
  Experta hasta jaque mate; y el acceso a
  historial y condecoraciones. Seleccionó los dos temas y confirmó al reabrir
  desde otra carpeta que se conservaban el tema oscuro, la partida y el
  historial. La IA respondió por la interfaz; no se inspeccionó el worker
  desde DevTools en el ejecutable.
- **Promoción.** Contra el Aprendiz se aplicó `b5-b6=Alfil` en `imperial`
  y `e5-d6=Alfil` en `caballeria`, con las cuatro piezas disponibles en ambos
  diálogos. En el ejercicio de promoción de Academia para `los-alamos`,
  el diálogo solo ofreció caballo, dama y torre y el ejercicio quedó resuelto
  al elegir dama.
- **Muestra de rendimiento en destino.** A 1920 × 1080 y 96 DPI, la acción
  de portada estuvo disponible en 876 ms en la primera apertura del perfil
  y la de reanudar en 1074 ms tras el cierre. La suma de conjuntos de trabajo
  del ejecutable y procesos WebView2 hijos en portada fue de 435,6 MiB;
  puede contar páginas de memoria compartida más de una vez. Son
  observaciones de una ejecución, no medias ni objetivos.
- **Aceptación del PO.** El PO ejecutó el binario y confirmó que la lista
  de aceptación en Windows era correcta, incluido el primer arranque con
  perfil limpio y la red desconectada, el audio, el DPI y el aspecto visual.
  Es una comprobación manual comunicada por el PO; no se registraron
  la escala concreta ni el número de monitores.

## Lista de aceptación en Windows

Usa una cuenta de prueba con WebView2 instalado que no haya ejecutado Jade VI
portable. Desconecta la red **antes** de lanzar el ejecutable. No borres el
perfil de una cuenta que pueda contener progreso real.

| Recorrido | Resultado esperado |
|---|---|
| Primer arranque sin red | Abre sin consola ni archivos adjuntos. Aparecen portada, arte, fuentes y estilos sin errores; la IA funciona desde el origen interno. |
| Ventana y DPI | El título es `Jade VI — Ajedrez 6×6` y el icono es propio. Abre maximizada y permite restaurar, redimensionar, minimizar y cerrar. Repite con escala superior al 100 % y, si hay otro monitor, mueve la ventana entre ambos. |
| Instancia única | Con el juego abierto, vuelve a ejecutar `Jade-VI.exe`: no aparece otra ventana ni otro juego independiente. Repite con la ventana minimizada y comprueba que la existente vuelve al frente sin perder la partida. |
| Variantes y promoción | Las tres variantes muestran su disposición inicial y cumplen el [reglamento](rules-and-variants.md). `imperial` y `caballeria` ofrecen dama, torre, alfil y caballo; `los-alamos` excluye el alfil. |
| Partida e IA | Completa una partida contra la IA. Comprueba que el rival responde mediante el worker en los cinco niveles. |
| Academia y progreso | Completa un ejercicio y consulta historial, estadísticas y condecoraciones tras el cierre de una partida. |
| Sonido y temas | Escucha un efecto con sonido activo y comprueba el silencio con el ajuste desactivado. Revisa el aspecto claro y el oscuro. |
| Reinicio | Deja una partida en curso. Cierra, vuelve a abrir y reanuda. Confirma que preferencias, partida y progreso siguen disponibles al mover el ejecutable a otra carpeta. |

Para registrar métricas comparables, anota la versión de Windows y WebView2,
resolución y escala. Mide el tiempo desde el lanzamiento hasta que se puede
usar la portada, por separado en la primera apertura y las posteriores. El
script informa del tamaño del ejecutable.

La comparación visual con la web y la aceptación del PO son distintas de la
compilación cruzada y de los recorridos automatizados.
