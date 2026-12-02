# SoundSticker

**Stickers con sonido para WhatsApp Web.** La web es una guía para instalar y
usar la extensión; la extensión es la que crea el sticker con audio y lo envía
desde WhatsApp Web.

## Cómo funciona

Un sticker con sonido son **dos archivos en un mismo mensaje**: un `.webp`
animado y un `.ogg/Opus` separados, unidos en el protobuf `audioStickerMessage`
(campo 134) con un `audioMessage` anidado. La extensión usa módulos internos de
WhatsApp Web para subir el audio y enviar el sticker. Todo se procesa en el
navegador.

> **No oficial:** usa internals que pueden cambiar y las condiciones de WhatsApp
> no autorizan herramientas de terceros. Usala bajo tu responsabilidad.
> Solo **Chrome / Edge / Brave de escritorio**; no Safari, Firefox ni móvil.

## Instalar la extensión

1. Descargá `soundsticker-extension.zip` desde la web (
   `https://<usuario>.github.io/sticker-sound/`) o generalo con
   `npm run pack:extension`.
2. Descomprimilo en una carpeta permanente.
3. `chrome://extensions` → **Modo de desarrollador** →
   **Cargar extensión sin empaquetar** → elegir la carpeta.
4. Abrir `web.whatsapp.com` y tocar el ícono verde de SoundSticker.

## Uso

1. Elegí un video (pestaña **Video** usa su sonido original) o imagen/GIF + audio.
2. Recortá el tramo, mové el recuadro 1:1, tocá **Calcular opciones**.
3. **Crear y enviar**. Para usarlo en el celular: enviarlo a
   **Mensaje a ti mismo** → mantener presionado → **Favorito**.

Límites: sticker ≤ 1 MB, audio ≤ 1 MB, WebP 64–512 px, hasta 30 fps. Quien
recibe necesita una versión de WhatsApp que reproduzca stickers con sonido.

**Idioma:** la extensión arranca en el idioma del sistema/navegador (español,
inglés o portugués). Si preferís otro, usá los botones **ES | EN | PT** del
panel: la elección queda guardada y gana sobre la detección automática.

## Desarrollo

```bash
npm install
npm run dev       # genera el ZIP en public/ y sirve la web en 0.0.0.0:5173
npm run build     # genera el ZIP y compila dist/
npm run preview   # 0.0.0.0:4173
```

`dist/` es estático y funciona en cualquier host. Las rutas son relativas
(`base: './'`), así que sirve también bajo un subpath de GitHub Pages.

## Deploy automático

`.github/workflows/deploy.yml` publica `dist/` en cada push a `main`. En el repo:
**Settings → Pages → Source: GitHub Actions**.

## Estructura

```
src/                 web: guía de instalación y uso
public/              ZIP de la extensión (se genera en prebuild), iconos, SW
extension/           extensión MV3 adaptada (ver THIRD_PARTY.md)
dev/                 harness para probar la conversión sin WhatsApp
.github/workflows/   deploy a GitHub Pages
```

## Licencia y créditos

`extension/` y `dev/` son adaptaciones de
[Shirtep/WA-audio-stickers](https://github.com/Shirtep/WA-audio-stickers) bajo
**PolyForm Noncommercial 1.0.0**: no se pueden usar con fines comerciales.
Ver [`LICENSE-WA-audio-stickers.md`](LICENSE-WA-audio-stickers.md) y
[`THIRD_PARTY.md`](THIRD_PARTY.md).
