package main

import (
	"os"
	"regexp"
	"testing"
)

type fakeWindow struct {
	unminimised bool
	restored    bool
	focused     bool
}

func (w *fakeWindow) UnMinimise() { w.unminimised = true }
func (w *fakeWindow) Restore()    { w.restored = true }
func (w *fakeWindow) Focus()      { w.focused = true }

func TestFocusExistingWindow(t *testing.T) {
	fake := &fakeWindow{}
	focusExistingWindow(func() (focusableWindow, bool) { return fake, true })
	if !fake.unminimised || fake.restored || !fake.focused {
		t.Fatalf("window = {unminimised: %v, restored: %v, focused: %v}, want true, false, true",
			fake.unminimised, fake.restored, fake.focused)
	}
}

func TestFocusExistingWindowMissing(t *testing.T) {
	focusExistingWindow(func() (focusableWindow, bool) { return nil, false })
	focusExistingWindow(func() (focusableWindow, bool) { return nil, true })
}

func TestFocusExistingWindowDoesNotRestoreMaximisedWindow(t *testing.T) {
	fake := &fakeWindow{}
	focusExistingWindow(func() (focusableWindow, bool) { return fake, true })
	if fake.restored {
		t.Fatal("Restore desmaximiza la ventana en Wails; relanzar debe conservar su estado")
	}
}

func TestAppInstanceIdentity(t *testing.T) {
	if appInstanceID != "net.jadevi.jade-vi" {
		t.Errorf("appInstanceID = %q, want %q", appInstanceID, "net.jadevi.jade-vi")
	}
	if mainWindowName != "main" {
		t.Errorf("mainWindowName = %q, want %q", mainWindowName, "main")
	}
}

func TestMainConfiguresSingleInstance(t *testing.T) {
	source, err := os.ReadFile("main.go")
	if err != nil {
		t.Fatal(err)
	}
	text := string(source)
	for _, fragment := range []string{
		"SingleInstance: &application.SingleInstanceOptions{",
		"UniqueID: appInstanceID,",
		"OnSecondInstanceLaunch:",
		"focusExistingWindow(",
		"GetByName(mainWindowName)",
	} {
		if !regexp.MustCompile(regexp.QuoteMeta(fragment)).MatchString(text) {
			t.Errorf("desktop/main.go no contiene %q", fragment)
		}
	}
	if !regexp.MustCompile(`Name:\s+mainWindowName,`).MatchString(text) {
		t.Error("desktop/main.go no crea la ventana con mainWindowName")
	}
}
