<p align="center">
  <img src="extension/icons/icono.svg" width="88" alt="SoundSticker" />
</p>

<h1 align="center">SoundSticker</h1>

<p align="center">
  <strong>Stickers con sonido para WhatsApp Web.</strong><br />
  Subí un video, recortá el tramo y enviá el sticker con audio desde el navegador.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/browser-Chrome%20%7C%20Edge%20%7C%20Brave-brightgreen" alt="Chromium" />
  <img src="https://img.shields.io/badge/processing-100%25%20local-blue" alt="Local" />
  <img src="https://img.shields.io/badge/project-unofficial-orange" alt="Unofficial" />
  <img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial-lightgrey" alt="License" />
</p>

<p align="center">
  <a href="https://lukdaa.github.io/sticker-sound/"><strong>Descargar extensión</strong></a>
  ·
  <a href="https://github.com/LuKDaa/sticker-sound">Repositorio</a>
  ·
  <a href="https://lukdaa.github.io/sticker-sound/privacy.html">Privacidad</a>
</p>

![Panel de SoundSticker](store/screenshot-1.png)

## Qué hace

- Convierte un **video** (con su audio original), una imagen o un GIF en un sticker con sonido.
- Recorta el tramo con un editor de forma de onda y ajusta el encuadre 1:1.
- Calcula resolución y fps según el límite de **1 MB** del sticker.
- Envía el sticker directamente desde **WhatsApp Web**, sin pasar por un archivo intermedio.
- Interfaz en **español, inglés y portugués**, con detección automática del idioma del sistema.
- La web de instalación está en **español e inglés** (selector ES/EN) y muestra la versión del ZIP que ofrece.
- El video y el audio se procesan **en el navegador**: no hay servidor de SoundSticker ni subida de archivos.

> **Proyecto no oficial**, sin relación con WhatsApp ni Meta. Usa funciones internas de WhatsApp Web que pueden cambiar sin aviso. Las condiciones de WhatsApp no autorizan herramientas de terceros: usalo bajo tu responsabilidad.

## Por qué una extensión

Un sticker con sonido son **dos archivos en un mismo mensaje**: un WebP animado y un Ogg/Opus separados, unidos en el protobuf `audioStickerMessage` (campo 134) con un `audioMessage` anidado. WhatsApp no expone una API pública para esto.

La extensión ejecuta código **dentro del origen de `web.whatsapp.com`** (content script en `world: MAIN`), que es lo único que permite usar los módulos internos de la página, las credenciales de la sesión y las claves de cifrado. Una web común está limitada por la *same-origin policy* y CORS: no puede leer ni ejecutar JavaScript de otro origen. Por eso no existe una versión puramente web.

## Instalación

1. Descargá [`soundsticker-extension.zip`](https://lukdaa.github.io/sticker-sound/soundsticker-extension.zip) desde la web del proyecto.
2. Descomprimilo en una carpeta permanente, por ejemplo `Documentos/soundsticker-extension`.
3. Abrí `chrome://extensions` (o `edge://extensions`) y activá **Modo de desarrollador**.
4. Tocá **Cargar extensión sin empaquetar** y elegí esa carpeta.
5. Abrí [web.whatsapp.com](https://web.whatsapp.com), entrá al chat y tocá el ícono verde de SoundSticker. Si la pestaña ya estaba abierta, recargala con F5.

**Requisitos:** Chrome, Edge o Brave de escritorio. No funciona en Safari, Firefox ni navegadores móviles.

## Uso

1. **Video:** usa el audio original del clip. Las otras pestañas permiten combinar imagen/GIF con un audio aparte.
2. **Tramo y encuadre:** arrastrá las asas verdes para recortar y mové el recuadro 1:1.
3. **Formato:** tocá *Calcular opciones* y elegí la combinación que entre en 1 MB.
4. **Crear y enviar:** agregá paquete y autor si querés y enviá el sticker.

Para usarlo en el celular: enviá el sticker a **Mensaje a ti mismo**; en el teléfono, mantener presionado → **Favorito**, y usalo desde la bandeja en cualquier chat.

**Límites:** sticker ≤ 1 MB · audio ≤ 1 MB · WebP de 64 a 512 px · hasta 30 fps. Quien recibe necesita una versión de WhatsApp que reproduzca stickers con sonido.

## Desarrollo

```bash
npm install
npm run dev       # genera el ZIP en public/ y sirve la web en 0.0.0.0:5173
npm run build     # genera el ZIP y compila dist/
npm run preview   # sirve dist/ en 0.0.0.0:4173
```

`npm run pack:extension` genera el ZIP de la extensión en `public/soundsticker-extension.zip`.

```
src/                 Web: guía de instalación y uso
extension/          Extensión MV3 (adaptada, ver THIRD_PARTY.md)
dev/                Harness para probar la conversión sin WhatsApp
store/              Capturas para el Chrome Web Store
public/             ZIP de la extensión, iconos, SW y política de privacidad
.github/workflows/  Deploy automático a GitHub Pages
```

El deploy es automático: `.github/workflows/deploy.yml` publica `dist/` en cada push a `main`. Para habilitarlo: **Settings → Pages → Source: GitHub Actions**.

## Privacidad

La conversión ocurre localmente. La extensión guarda en `chrome.storage.local` un registro de diagnóstico (sin números de teléfono ni claves), el idioma elegido y metadatos opcionales del sticker. No hay servidores propios. Detalle completo en la [política de privacidad](https://lukdaa.github.io/sticker-sound/privacy.html).

## Créditos y licencia

`extension/` y `dev/` son adaptaciones de [WA-audio-stickers](https://github.com/Shirtep/WA-audio-stickers), de Shirtep, bajo **PolyForm Noncommercial 1.0.0**: se permite usar, estudiar, modificar y compartir, pero **no vender ni usar con fines comerciales**. Ver [THIRD_PARTY.md](THIRD_PARTY.md) y [LICENSE-WA-audio-stickers.md](LICENSE-WA-audio-stickers.md).

El resto del proyecto es de uso libre y gratuito. Se ofrece tal cual, sin garantías.
