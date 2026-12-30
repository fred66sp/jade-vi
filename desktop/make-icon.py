#!/usr/bin/env python3
"""Deriva el ICO de Windows del SVG de Jade VI con librsvg y Cairo locales."""

import ctypes
import ctypes.util
import struct
import sys
import tempfile
from pathlib import Path

SIZES = (16, 24, 32, 48, 64, 128, 256)
CAIRO_FORMAT_ARGB32 = 0
CAIRO_STATUS_SUCCESS = 0


class GError(ctypes.Structure):
    _fields_ = [
        ("domain", ctypes.c_uint32),
        ("message", ctypes.c_char_p),
        ("code", ctypes.c_int),
    ]


class RsvgRectangle(ctypes.Structure):
    _fields_ = [
        ("x", ctypes.c_double),
        ("y", ctypes.c_double),
        ("width", ctypes.c_double),
        ("height", ctypes.c_double),
    ]


def load_library(name):
    path = ctypes.util.find_library(name)
    if not path:
        raise RuntimeError(f"no se encontró la biblioteca local {name}")
    return ctypes.CDLL(path)


def bind_libraries():
    rsvg = load_library("rsvg-2")
    cairo = load_library("cairo")
    gobject = load_library("gobject-2.0")

    rsvg.rsvg_handle_new_from_file.argtypes = [ctypes.c_char_p, ctypes.POINTER(ctypes.POINTER(GError))]
    rsvg.rsvg_handle_new_from_file.restype = ctypes.c_void_p
    rsvg.rsvg_handle_render_document.argtypes = [
        ctypes.c_void_p,
        ctypes.c_void_p,
        ctypes.POINTER(RsvgRectangle),
        ctypes.POINTER(ctypes.POINTER(GError)),
    ]
    rsvg.rsvg_handle_render_document.restype = ctypes.c_int

    gobject.g_object_unref.argtypes = [ctypes.c_void_p]
    gobject.g_error_free.argtypes = [ctypes.POINTER(GError)]

    cairo.cairo_image_surface_create.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_int]
    cairo.cairo_image_surface_create.restype = ctypes.c_void_p
    cairo.cairo_create.argtypes = [ctypes.c_void_p]
    cairo.cairo_create.restype = ctypes.c_void_p
    cairo.cairo_destroy.argtypes = [ctypes.c_void_p]
    cairo.cairo_surface_destroy.argtypes = [ctypes.c_void_p]
    cairo.cairo_surface_write_to_png.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
    cairo.cairo_surface_write_to_png.restype = ctypes.c_int

    return rsvg, cairo, gobject


def take_error(error):
    if not error:
        return "error desconocido"
    message = error.contents.message.decode("utf-8", "replace") if error.contents.message else "error desconocido"
    return message


def render_ico(svg_path, ico_path):
    rsvg, cairo, gobject = bind_libraries()
    error = ctypes.POINTER(GError)()
    handle = rsvg.rsvg_handle_new_from_file(str(svg_path).encode(), ctypes.byref(error))
    if not handle:
        message = take_error(error)
        if error:
            gobject.g_error_free(error)
        raise RuntimeError(f"no se pudo abrir {svg_path}: {message}")

    images = []
    try:
        with tempfile.TemporaryDirectory(prefix="jade-vi-icon-") as tmp:
            for size in SIZES:
                surface = cairo.cairo_image_surface_create(CAIRO_FORMAT_ARGB32, size, size)
                if not surface:
                    raise RuntimeError(f"no se pudo crear la superficie de {size} px")
                cr = cairo.cairo_create(surface)
                if not cr:
                    cairo.cairo_surface_destroy(surface)
                    raise RuntimeError(f"no se pudo crear el contexto de {size} px")
                viewport = RsvgRectangle(0.0, 0.0, float(size), float(size))
                render_error = ctypes.POINTER(GError)()
                ok = rsvg.rsvg_handle_render_document(handle, cr, ctypes.byref(viewport), ctypes.byref(render_error))
                cairo.cairo_destroy(cr)
                if not ok:
                    message = take_error(render_error)
                    if render_error:
                        gobject.g_error_free(render_error)
                    cairo.cairo_surface_destroy(surface)
                    raise RuntimeError(f"no se pudo renderizar {size} px: {message}")

                png_path = Path(tmp) / f"{size}.png"
                status = cairo.cairo_surface_write_to_png(surface, str(png_path).encode())
                cairo.cairo_surface_destroy(surface)
                if status != CAIRO_STATUS_SUCCESS:
                    raise RuntimeError(f"no se pudo escribir el PNG de {size} px (estado {status})")
                images.append((size, png_path.read_bytes()))
    finally:
        gobject.g_object_unref(handle)

    header = bytearray(struct.pack("<HHH", 0, 1, len(images)))
    offset = 6 + 16 * len(images)
    for size, png in images:
        dimension = 0 if size >= 256 else size
        header += struct.pack("<BBBBHHII", dimension, dimension, 0, 0, 1, 32, len(png), offset)
        offset += len(png)
    for _, png in images:
        header += png
    ico_path.parent.mkdir(parents=True, exist_ok=True)
    ico_path.write_bytes(header)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Uso: python3 desktop/make-icon.py <favicon.svg> <salida.ico>", file=sys.stderr)
        sys.exit(2)
    source = Path(sys.argv[1])
    if not source.is_file():
        print(f"No existe el SVG de origen: {source}", file=sys.stderr)
        sys.exit(1)
    try:
        render_ico(source, Path(sys.argv[2]))
    except RuntimeError as exc:
        print(f"Error al derivar el icono: {exc}", file=sys.stderr)
        sys.exit(1)
