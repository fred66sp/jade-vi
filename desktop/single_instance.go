package main

// appInstanceID identifica la instancia única de Jade VI (mutex en Windows y
// nombre de bus en Linux); mainWindowName es el nombre de su ventana única.
const (
	appInstanceID  = "net.jadevi.jade-vi"
	mainWindowName = "main"
)

type focusableWindow interface {
	UnMinimise()
	Focus()
}

// focusExistingWindow desminimiza y enfoca sin desmaximizar la ventana activa.
func focusExistingWindow(find func() (focusableWindow, bool)) {
	window, ok := find()
	if !ok || window == nil {
		return
	}
	window.UnMinimise()
	window.Focus()
}
