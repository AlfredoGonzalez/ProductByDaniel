#!/usr/bin/env python3
"""Recorta el fondo de una foto de cara y la guarda con transparencia.

Uso:
  python3 herramientas/recortar_cara.py foto.webp assets/cara.png [--tol 38] [--suavizado 2] [--ancho 800]

Funciona quitando el color de fondo que toca los bordes de la imagen (fondo liso o casi liso).
Si el fondo es complicado, usa una herramienta de recorte con IA y guarda el PNG en assets/cara.png.
Requiere: Pillow y numpy.  Después ajusta los ojos en css/estilos.css (variables --ojo-*).
"""
import argparse
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

p = argparse.ArgumentParser()
p.add_argument("entrada"); p.add_argument("salida")
p.add_argument("--tol", type=float, default=38, help="tolerancia de color del fondo (0-255)")
p.add_argument("--suavizado", type=float, default=2, help="desenfoque del borde en px")
p.add_argument("--ancho", type=int, default=800, help="ancho final")
a = p.parse_args()

im = Image.open(a.entrada).convert("RGBA")
arr = np.asarray(im).astype(np.int16)
h, w = arr.shape[:2]
if (arr[:, :, 3] < 10).mean() > 0.02:      # la imagen ya trae transparencia: solo recortar y ajustar tamaño
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    r = a.ancho / im.width
    im = im.resize((a.ancho, round(im.height * r)), Image.LANCZOS)
    im.save(a.salida)
    print(f"Ya tenía transparencia. Listo: {a.salida} ({im.width}x{im.height})")
    raise SystemExit
bordes = np.concatenate([arr[0, :, :3], arr[-1, :, :3], arr[:, 0, :3], arr[:, -1, :3]])
fondo = np.median(bordes, axis=0)
cerca = np.abs(arr[:, :, :3] - fondo).max(axis=2) <= a.tol

fuera = np.zeros((h, w), bool)
cola = deque()
for x in range(w):
    for y in (0, h - 1):
        if cerca[y, x] and not fuera[y, x]: fuera[y, x] = True; cola.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if cerca[y, x] and not fuera[y, x]: fuera[y, x] = True; cola.append((y, x))
while cola:
    y, x = cola.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and cerca[ny, nx] and not fuera[ny, nx]:
            fuera[ny, nx] = True; cola.append((ny, nx))

alfa = Image.fromarray(np.where(fuera, 0, 255).astype(np.uint8))
alfa = alfa.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(a.suavizado))
im.putalpha(alfa)
im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
r = a.ancho / im.width
im = im.resize((a.ancho, round(im.height * r)), Image.LANCZOS)
im.save(a.salida)
print(f"Listo: {a.salida} ({im.width}x{im.height}). Ajusta height/aspect en .cara si la proporción no es 4:5.")
