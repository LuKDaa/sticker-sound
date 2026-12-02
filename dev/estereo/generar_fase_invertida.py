#!/usr/bin/env python3
"""Genera fase_invertida.mp4: 6 s de melodía con el canal derecho exactamente invertido (R = -L).

Es la prueba definitiva de estéreo: escuchado con audífonos, en estéreo suena normal (algo
"abierto"), pero si el reproductor mezcla a mono, L + R = 0 y no se oye nada. La barra de abajo
avanza para ver que el sticker se está reproduciendo aunque no suene.

Uso: python3 generar_fase_invertida.py [FUENTE.ttf] [salida.mp4]   (requiere ffmpeg y numpy)
"""
import subprocess, sys, tempfile, os, wave
import numpy as np

font = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf"
out = sys.argv[2] if len(sys.argv) > 2 else "fase_invertida.mp4"
SR, DUR = 48000, 6.0

# Melodía: arpegio de Do mayor que sube y baja, una nota cada 0,25 s, con armónicos y caída suave.
notas = [60, 64, 67, 72, 76, 72, 67, 64]
t = np.arange(int(SR * DUR)) / SR
L = np.zeros_like(t)
paso = 0.25
for k in range(int(DUR / paso)):
    f = 440 * 2 ** ((notas[k % len(notas)] - 69) / 12)
    i0, i1 = int(k * paso * SR), int((k + 1) * paso * SR)
    tt = t[i0:i1] - k * paso
    env = np.minimum(1, tt / 0.005) * np.exp(-tt * 9)
    L[i0:i1] += env * (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt) + 0.15 * np.sin(6 * np.pi * f * tt))
L *= 0.6 / np.max(np.abs(L))
fade = int(0.01 * SR); L[:fade] *= np.linspace(0, 1, fade); L[-fade:] *= np.linspace(1, 0, fade)
st = np.stack([L, -L], axis=1)  # R = -L

parts = [
    rf"drawtext=fontfile={font}:text='FASE INVERTIDA':x=(w-tw)/2:y=40:fontsize=54:fontcolor=white",
    rf"drawtext=fontfile={font}:text='Derecho = izquierdo al reves':x=(w-tw)/2:y=112:fontsize=24:fontcolor=gray",
    rf"drawtext=fontfile={font}:text='Escuchalo con audifonos':x=(w-tw)/2:y=190:fontsize=28:fontcolor=yellow",
    rf"drawtext=fontfile={font}:text='Suena la melodia = llega en estereo':x=(w-tw)/2:y=250:fontsize=23:fontcolor=0x7ee0b4",
    rf"drawtext=fontfile={font}:text='Silencio = WhatsApp lo pasa a mono':x=(w-tw)/2:y=290:fontsize=23:fontcolor=0xff8fc8",
]
# 12 casillas que se encienden cada 0,5 s: muestran que el sticker se está reproduciendo.
for k in range(12):
    x = 22 + k * 39
    parts.append(f"drawbox=x={x}:y=390:w=33:h=48:color=gray:t=3")
    parts.append(f"drawbox=x={x}:y=390:w=33:h=48:color=0xc0398a:t=fill:enable='gte(t,{k * 0.5})'")
parts.append(rf"drawtext=fontfile={font}:text='%{{eif\:floor(t)\:d}} s':x=(w-tw)/2:y=455:fontsize=26:fontcolor=white")

with tempfile.TemporaryDirectory() as d:
    wav = os.path.join(d, "audio.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").tobytes())
    graph = os.path.join(d, "graph.txt")
    with open(graph, "w") as f:
        f.write(f"color=c=black:s=512x512:r=30:d={DUR},format=yuv420p," + ",".join(parts) + "[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-/filter_complex", graph, "-i", wav, "-map", "[v]", "-map", "0:a",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-ac", "2",
                    "-shortest", "-movflags", "+faststart", out], check=True)
print("Creado", out)
