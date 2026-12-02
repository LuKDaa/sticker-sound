# Herramientas de desarrollo

Páginas para probar la extensión sin WhatsApp. Sírvelas desde la raíz del repositorio con un servidor local:

```sh
python3 -m http.server 8765
```

- `http://127.0.0.1:8765/dev/harness.html`: expone `testConvert(url, opciones)` y `testEstimate(url, opciones)`. Convierten un video (por ejemplo, uno servido desde una carpeta local) y comparan el peso estimado con el real.
- `http://127.0.0.1:8765/dev/ui-test.html`: monta el panel con Trusted Types obligatorio, como en WhatsApp Web. Ábrelo con `window.postMessage({ __waas: "togglePanel" }, location.origin)`.
- `calibracion/calibracion_desfase.mp4`: contador de milisegundos con un pitido en cada "0". Sirve para medir el desfase entre audio e imagen de un sticker en un celular. Se genera con `generar_calibracion.py`.
- `estereo/prueba_estereo.mp4`: pitidos que suenan solo por la izquierda, solo por la derecha, al centro y con un canal invertido. Sirve para saber si el audio de un sticker llega en estéreo: escuchado con audífonos, si el último tramo («FASE INVERTIDA») no suena, el audio se mezcló a mono. Se genera con `generar_estereo.py`.
- `estereo/fase_invertida.mp4`: 6 s de melodía con el canal derecho invertido respecto al izquierdo. Es la prueba definitiva: en estéreo suena, y si el reproductor mezcla a mono queda en silencio. Se genera con `generar_fase_invertida.py`.
