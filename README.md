# SoundSticker

Video → **MP4 con audio** listo para probar como sticker sonoro en WhatsApp.
Cargás un video, elegís el fragmento (máx. 5 s) y la app genera un archivo
**512×512, H.264 + AAC 48 kHz mono, con la pista de audio original del video**.
Todo se procesa en el navegador: nada se sube a un servidor.

## Los dos caminos (importante)

**Camino oficial (Android, por cuenta):** WhatsApp extrae el audio dentro de su
propio editor (`StickerAudioExtractor` + `StickerOpusEncoder`) y el botón de onda
se habilita con rollout gradual (beta 2.26.47.1+, noviembre 2026). El MP4 que
genera la PWA es la fuente correcta, pero si tu cuenta no tiene el botón, el
sticker sale **silencioso** y ninguna app puede forzarlo.

**Camino no oficial (WhatsApp Web, incluido acá):** un sticker con sonido son
**dos archivos en un mismo mensaje**: un `.webp` animado y un `.ogg/Opus`
separados, unidos en el protobuf `audioStickerMessage` (campo 134) con un
`audioMessage` anidado. La extensión de [`extension/`](extension/) usa módulos
internos de WhatsApp Web para subir el audio y enviar el sticker. Es lo que
usa [WA-audio-stickers](https://github.com/Shirtep/WA-audio-stickers), adaptado
acá con licencia PolyForm Noncommercial (ver [`THIRD_PARTY.md`](THIRD_PARTY.md)).

> **Aviso:** la extensión es no oficial, usa internals que pueden cambiar sin
> aviso y las condiciones de WhatsApp no autorizan herramientas de terceros.
> Podría traer restricciones de cuenta. Usala bajo tu responsabilidad. Solo
> Chrome/Edge/Brave de escritorio; no Firefox, Safari ni móvil.

## Qué hace StikSound (análisis del repo)

Bajé `SilverFeit/StikSound` y revisé el código; no hay ningún truco oculto:

- `packages/core/src/domain/types.ts`: `video-mp4` es el perfil principal;
  `native-sound-sticker` tiene `enabled: false`.
- `packages/core/src/use-cases/project-controller.ts:765`: al pedir ese perfil
  tira `export-unsupported` (“Native WhatsApp sound sticker export is disabled”).
- `packages/media-web/src/web-media-engine.ts:526`: el MP4 se muxea con
  `mp4-muxer`, video AVC 512×512 y audio AAC **48 kHz mono**, `fastStart`.
- Sus propios textos (`es.json`, README, CLI) repiten que el MP4 **no es un
  sticker**, que pegarlo en el chat envía un video, y que solo funciona en
  algunas cuentas beta de Android desde *Stickers → Crear → galería*.

Es decir: StikSound entrega exactamente lo mismo que nuestra PWA — un MP4 con
audio — y documenta honestamente el límite del camino oficial. La diferencia acá
es la extensión incluida, que cubre el camino no oficial desde WhatsApp Web.

## Formato de salida

| Parámetro | Valor |
| --- | --- |
| Contenedor | MP4 con `+faststart` |
| Video | H.264 Constrained Baseline, 512×512, 24 fps, `yuv420p` |
| Audio | AAC-LC, 48 kHz, mono, 64 kbps — **original del video** |
| Duración | 3 / 4 / 5 s, con selector de inicio |
| Procesamiento | ffmpeg.wasm (core single-thread), sin servidor, sin subidas |

Si el video no tiene pista de audio, o es prácticamente silencioso, la app lo
detecta y te avisa antes de generar. Según tu elección, **no se agrega audio
artificial**.

## Uso

```bash
npm install          # postinstall: copia el core de ffmpeg a public/ffmpeg
npm run dev          # escucha en 0.0.0.0:5173
npm run build        # typecheck + build en dist/
npm run preview      # escucha en 0.0.0.0:4173
```

`dev` y `preview` escuchan en **todas las interfaces**, así que desde otro
dispositivo de la misma red se abre con `http://<IP-de-la-PC>:5173` (en esta
máquina: `http://192.168.100.240:5173`). Probado: carga y convierte videos
normalmente por IP de LAN.

> Nota sobre el botón **Compartir** en Android: `navigator.share` con archivos
> solo existe en contexto seguro (HTTPS o `localhost`). Si abrís la PWA por
> `http://<IP>:5173`, el botón no puede compartir: ahora **descarga el MP4** y
> muestra un aviso para que lo compartas desde Descargas/Galería. Para que
> funcione el share nativo, serví la app por HTTPS (por ejemplo publicando
> `dist/` en GitHub Pages/Netlify, o con un túnel HTTPS). Igualmente, el service
> worker y la instalación PWA requieren HTTPS fuera de `localhost`.

### Envío real desde WhatsApp Web (extensión)

1. Generá el ZIP: `npm run pack:extension` → `soundsticker-extension.zip`.
2. Descomprimilo en una carpeta permanente (no la muevas después).
3. Chrome/Edge/Brave → `chrome://extensions` → activá **Modo de desarrollador**
   → **Cargar extensión sin empaquetar** → elegí la carpeta `extension/`.
4. Abrí `web.whatsapp.com`, entrá al chat y tocá el ícono verde de SoundSticker.
5. Elegí el video, recortá el tramo, calculá opciones y tocá **Crear y enviar**.

La extensión convierte el video a WebP animado + Opus (48 kHz mono) en el
navegador, activa localmente las AB props `sound_stickers_*` y envía el sticker
con audio. Quien lo recibe necesita una versión de WhatsApp que reproduzca
stickers con sonido. Para probar la conversión sin WhatsApp, abrí
`dev/harness.html`.

**Si querés usarlo en el celular:** la extensión no corre en móvil, pero podés
crear el sticker con sonido en la PC y enviarlo a **Mensaje a ti mismo**. En el
teléfono aparece como sticker con sonido en ese chat: mantener presionado →
**Favorito**, y después lo usás desde la bandeja de stickers en cualquier
conversación. Es la única forma de tener stickers con sonido en Android hoy sin
esperar el rollout de WhatsApp.

La PWA sigue sirviendo para generar el MP4 del camino oficial y como
herramienta independiente; la extensión es la que permite el envío real hoy.

## Deploy automático a GitHub Pages

El workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
compila y publica `dist/` en cada push a `main`.

1. Creá un repo en GitHub (por ejemplo `SoundSticker`) y pusheá el proyecto:

   ```bash
   git init
   git add .
   git commit -m "initial"
   git branch -M main
   git remote add origin https://github.com/<TU-USUARIO>/SoundSticker.git
   git push -u origin main
   ```

2. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Esperá a que el workflow “Deploy a GitHub Pages” termine. La URL será
   `https://<TU-USUARIO>.github.io/SoundSticker/`.

`npm ci` ejecuta el `postinstall` que copia el core de ffmpeg a `public/ffmpeg`,
así que no hay que commitear los binarios: el build los genera en CI. Las rutas
son relativas (`base: './'`), por eso funciona bajo el subpath del repo.

Al servir por HTTPS se habilitan el service worker, la instalación PWA y el
botón **Compartir** nativo en Android.

Podés arrastrar el video a cualquier parte de la página o pegarlo con
`Ctrl+V` / `Cmd+V`, como en la web de StikSound.

En **Ajustes** hay un recortador 1:1: arrastrá sobre el visor para mover el
encuadre, usá el slider de zoom (1× a 4×) para acercar y **Centrar** para
volver al cuadro original. El mismo valor se aplica en la conversión con un
filtro `crop=…` previo al escalado a 512×512, con lo que el MP4 final coincide
con lo que ves en el visor.

### Instalar la PWA

Chrome → menú → **Agregar a pantalla de inicio**. Funciona offline tras la
primera carga (service worker). No hay app nativa: todo es web/PWA, en
escritorio o en el celular.

## Estructura

```
src/
  App.tsx              UI y flujo
  lib/ffmpeg.ts        carga del core ffmpeg.wasm
  lib/video.ts         probe, volumen y conversión a MP4
  lib/download.ts      descarga y navigator.share
public/ffmpeg/         core servido localmente
public/sw.js           service worker
extension/             extension MV3 para WhatsApp Web (adaptada, ver THIRD_PARTY.md)
dev/                   harness de prueba de conversión sin WhatsApp
```

## Verificación

Chrome + videos generados con ffmpeg:

- 3 s con audio → MP4 512×512 H.264 + AAC 48 kHz mono, 3 s.
- 12 s con audio, inicio 6 s → MP4 de 5 s con audio.
- Video mudo → error claro, sin generar archivo.
- Extensión: sintaxis JS verificada con `node --check` y ZIP generado con
  `npm run pack:extension`. El envío real requiere sesión iniciada en WhatsApp
  Web y no se probó acá (no hay cuenta cargada).

## Licencia

El código propio es libre para uso no comercial. `extension/` y `dev/` son
adaptaciones de WA-audio-stickers bajo **PolyForm Noncommercial 1.0.0**: no se
pueden vender ni usar con fines de lucro. Detalles y créditos en
[`THIRD_PARTY.md`](THIRD_PARTY.md).
