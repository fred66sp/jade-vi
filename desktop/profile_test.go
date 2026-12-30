package main

import (
	"path/filepath"
	"testing"
)

func TestProfilePath(t *testing.T) {
	absBase := t.TempDir()
	got, err := profilePath(absBase)
	if err != nil {
		t.Fatalf("profilePath(%q) error = %v", absBase, err)
	}
	want := filepath.Join(absBase, profileDirName)
	if got != want {
		t.Errorf("profilePath(%q) = %q, want %q", absBase, got, want)
	}
	if !filepath.IsAbs(got) {
		t.Errorf("profilePath(%q) = %q, want absolute path", absBase, got)
	}

	for _, base := range []string{"", "relative", "./relative", "../relative"} {
		got, err := profilePath(base)
		if err == nil {
			t.Errorf("profilePath(%q) = %q, want error", base, got)
		}
	}
}
