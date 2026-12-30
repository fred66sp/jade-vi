package main

import (
	"fmt"
	"os"
	"path/filepath"
)

const profileDirName = "JadeVI"

// profileDir usa %LOCALAPPDATA% (os.UserCacheDir) para que el perfil de
// WebView2 y localStorage sean estables entre reinicios, fuera de la carpeta
// del ejecutable.
func profileDir() (string, error) {
	base, err := os.UserCacheDir()
	if err != nil {
		return "", fmt.Errorf("E-PROFILE-001: no se pudo resolver LOCALAPPDATA: %w", err)
	}
	return profilePath(base)
}

// profilePath rechaza bases vacías o relativas: Wails usaría entonces el
// perfil predeterminado en %APPDATA%\<ejecutable> y cambiaría el almacén.
func profilePath(base string) (string, error) {
	if base == "" || !filepath.IsAbs(base) {
		return "", fmt.Errorf("E-PROFILE-001: LOCALAPPDATA no es una ruta absoluta: %q", base)
	}
	return filepath.Join(base, profileDirName), nil
}
