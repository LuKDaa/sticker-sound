#!/usr/bin/env python3
"""Genera prueba_estereo.mp4: dice en pantalla por qué canal suena cada pitido.

Sirve para saber si el audio de un sticker llega en estéreo. Hay que escucharlo con audífonos:
  1. IZQUIERDA       pitidos graves solo en el canal izquierdo
  2. DERECHA         pitidos agudos solo en el canal derecho
  3. CENTRO          el mismo pitido en los dos canales
  4. FASE INVERTIDA  el mismo pitido en los dos, con el derecho invertido. Si en algún paso
                     se mezcla a mono, los canales se anulan y este tramo queda en silencio.

Uso: python3 generar_estereo.py [FUENTE.ttf] [salida.mp4]   (requiere ffmpeg)
"""
import subprocess, sys, tempfile, os

font = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf"
out = sys.argv[2] if len(sys.argv) > 2 else "prueba_estereo.mp4"
SEG = 2  # segundos por tramo
tramos = [  # (título, explicación, enciende L, enciende R, R invertido)
    ("IZQUIERDA", "Solo en el oido izquierdo", True, False, False),
    ("DERECHA", "Solo en el oido derecho", False, True, False),
    ("CENTRO", "En los dos oidos por igual", True, True, False),
    ("FASE INVERTIDA", "En los dos - si NO suena, se paso a mono", True, True, True),
]

def en(k):
    return f"between(t,{k * SEG},{(k + 1) * SEG - 0.001})"

parts = [
    rf"drawtext=fontfile={font}:text='Prueba de estereo':x=(w-tw)/2:y=22:fontsize=34:fontcolor=yellow",
    rf"drawtext=fontfile={font}:text='Escuchalo con audifonos':x=(w-tw)/2:y=64:fontsize=22:fontcolor=gray",
]
for k, (titulo, texto, l, r, inv) in enumerate(tramos):
    parts += [
        rf"drawtext=fontfile={font}:text='{titulo}':x=(w-tw)/2:y=128:fontsize={50 if len(titulo) > 10 else 66}:fontcolor=white:enable='{en(k)}'",
        rf"drawtext=fontfile={font}:text='{texto}':x=(w-tw)/2:y=212:fontsize=21:fontcolor=white:enable='{en(k)}'",
        rf"drawtext=fontfile={font}:text='{k + 1}/4':x=(w-tw)/2:y=470:fontsize=22:fontcolor=gray:enable='{en(k)}'",
    ]
    if l:
        parts.append(f"drawbox=x=40:y=270:w=196:h=170:color=0x2f8f6f:t=fill:enable='{en(k)}'")
    if r:
        parts.append(f"drawbox=x=276:y=270:w=196:h=170:color={'0xc0398a' if inv else '0x2f8f6f'}:t=fill:enable='{en(k)}'")
parts += [
    "drawbox=x=40:y=270:w=196:h=170:color=white:t=4",
    "drawbox=x=276:y=270:w=196:h=170:color=white:t=4",
    rf"drawtext=fontfile={font}:text='L':x=40+(196-tw)/2:y=305:fontsize=96:fontcolor=white",
    rf"drawtext=fontfile={font}:text='R':x=276+(196-tw)/2:y=305:fontsize=96:fontcolor=white",
    rf"drawtext=fontfile={font}:text='-1':x=276+(196-tw)/2:y=405:fontsize=24:fontcolor=white:enable='{en(3)}'",
]
# Pitidos de 0,3 s cada 0,5 s, con envolvente de medio seno (sin clics).
env = "lt(mod(t,0.5),0.3)*sin(PI*mod(t,0.5)/0.3)"
seg = f"floor(t/{SEG})"
tono = lambda f: f"sin(2*PI*{f}*t)"
L = f"0.7*{env}*(eq({seg},0)*{tono(440)}+eq({seg},2)*{tono(660)}+eq({seg},3)*{tono(660)})"
R = f"0.7*{env}*(eq({seg},1)*{tono(880)}+eq({seg},2)*{tono(660)}-eq({seg},3)*{tono(660)})"
dur = SEG * len(tramos)
graph = (f"color=c=black:s=512x512:r=30:d={dur},format=yuv420p," + ",".join(parts) +
         f"[v];aevalsrc=exprs='{L}|{R}':c=stereo:s=48000:d={dur}[a]")
with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
    f.write(graph)
try:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-/filter_complex", f.name, "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-ac", "2",
                    "-movflags", "+faststart", out], check=True)
finally:
    os.unlink(f.name)
print("Creado", out)
