import { useEffect, useState } from 'react'

export type Lang = 'es' | 'en'

const KEY = 'soundsticker-lang'

const es = {
  tagline: 'Stickers con sonido para WhatsApp Web',
  installWeb: 'Instalar web',
  langTitle: 'Idioma',
  eyebrow: 'Extensión para Chrome · Edge · Brave',
  heroA: 'Tu video se convierte en un',
  heroB: 'sticker con sonido',
  lead: 'Instalá la extensión en la computadora, elegí un video y enviá el sticker desde WhatsApp Web. El audio viaja dentro del mismo mensaje: se procesa en tu navegador y nada se sube a un servidor de terceros.',
  download: 'Descargar extensión · ZIP',
  hintPlatforms: 'Chrome, Edge o Brave de escritorio · Windows, macOS y Linux · gratis',
  version: 'Versión de la extensión',
  installTitle: 'Instalación en 4 pasos',
  i1t: 'Descargá y descomprimí',
  i1b: 'Guardá el ZIP y extraelo en una carpeta permanente, por ejemplo `Documentos/soundsticker-extension`. No la borres ni la muevas después: el navegador carga la extensión desde ahí.',
  i2t: 'Activá el modo desarrollador',
  i2b: 'En Chrome o Edge abrí `chrome://extensions` (o `edge://extensions`) y activá **Modo de desarrollador** arriba a la derecha.',
  i3t: 'Cargá la extensión',
  i3b: 'Tocá **Cargar extensión sin empaquetar** y elegí la carpeta que contiene `manifest.json`.',
  i4t: 'Listo para usar',
  i4b: 'Abrí [web.whatsapp.com](https://web.whatsapp.com), entrá al chat y tocá el ícono verde de SoundSticker. Si la pestaña ya estaba abierta, recargala con F5.',
  useTitle: 'Cómo crear tu sticker con sonido',
  u1t: 'Elegí el video',
  u1b: 'La pestaña **Video** usa el sonido original del clip. También podés combinar una imagen o un GIF con un audio aparte desde las otras pestañas.',
  u2t: 'Recortá y encuadrá',
  u2b: 'Arrastrá las asas verdes para marcar inicio y fin, mové el recuadro de **Recorte 1:1** y tocá **Calcular opciones** para ver qué resolución y fps caben en el límite de 1 MB.',
  u3t: 'Creá y enviá',
  u3b: 'Agregá paquete y autor si querés, tocá **Crear y enviar** y revisá la vista previa. WhatsApp muestra un ícono de sonido en el sticker.',
  u4t: 'Usalo en el celular',
  u4b: 'Enviá el sticker a **Mensaje a ti mismo**. En el teléfono, mantener presionado → **Favorito**, y usalo desde la bandeja en cualquier chat.',
  limitsTitle: 'Antes de empezar',
  l1: '**Sí:** Chrome, Edge o Brave de escritorio con WhatsApp Web.',
  l2: '**No:** Safari, Firefox ni navegadores de celular.',
  l3: 'El límite del sticker es **1 MB**; la tabla de opciones te dice qué cabe.',
  l4: 'Quien recibe necesita una versión de WhatsApp que reproduzca stickers con sonido.',
  l5: 'En la app de WhatsApp, los stickers con sonido duran hasta **10 segundos**. Con la extensión podés superar ese límite: a mayor duración, menor resolución y fps para entrar en **1 MB**.',
  notice: 'Proyecto **no oficial**: usa funciones internas de WhatsApp Web que pueden cambiar. Las condiciones de WhatsApp no autorizan herramientas de terceros; usalo bajo tu responsabilidad.',
  faq: 'Preguntas frecuentes',
  faq1q: '¿Por qué no puedo hacerlo desde el celular?',
  faq1a: 'WhatsApp solo permite crear stickers con sonido desde su editor, y esa función se habilita por cuenta. La extensión usa el protocolo de WhatsApp Web para enviar el sticker y el audio juntos; eso requiere un navegador de escritorio con Chromium.',
  faq2q: '¿Y el MP4 con audio que generaba la web?',
  faq2a: 'Era la fuente para el camino oficial de Android, pero si tu cuenta no tiene el botón de onda, WhatsApp lo convierte en sticker silencioso. Por eso la web ahora te lleva directo a la extensión, que es lo que sí funciona.',
  faq3q: '¿Se puede usar en iPhone?',
  faq3a: 'No para crear el sticker. Podés recibir y escuchar stickers con sonido, pero la creación desde Safari o iOS no está soportada.',
  footerText: 'SoundSticker · sticker con sonido para WhatsApp Web',
  privacy: 'Privacidad',
  github: 'GitHub',
  title: 'SoundSticker · stickers con sonido para WhatsApp Web',
}

const en: typeof es = {
  tagline: 'Sound stickers for WhatsApp Web',
  installWeb: 'Install web',
  langTitle: 'Language',
  eyebrow: 'Extension for Chrome · Edge · Brave',
  heroA: 'Your video becomes a',
  heroB: 'sound sticker',
  lead: 'Install the extension on your computer, choose a video and send the sticker from WhatsApp Web. The audio travels inside the same message: everything is processed in your browser and nothing is uploaded to a third-party server.',
  download: 'Download extension · ZIP',
  hintPlatforms: 'Desktop Chrome, Edge or Brave · Windows, macOS and Linux · free',
  version: 'Extension version',
  installTitle: 'Install in 4 steps',
  i1t: 'Download and unzip',
  i1b: 'Save the ZIP and extract it into a permanent folder, for example `Documents/soundsticker-extension`. Do not delete or move it later: the browser loads the extension from there.',
  i2t: 'Enable developer mode',
  i2b: 'In Chrome or Edge open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode** in the top right.',
  i3t: 'Load the extension',
  i3b: 'Click **Load unpacked** and select the folder that contains `manifest.json`.',
  i4t: 'Ready to use',
  i4b: 'Open [web.whatsapp.com](https://web.whatsapp.com), enter a chat and click the green SoundSticker icon. If the tab was already open, reload it with F5.',
  useTitle: 'How to create your sound sticker',
  u1t: 'Choose the video',
  u1b: 'The **Video** tab uses the clip’s original sound. The other tabs let you combine an image or GIF with a separate audio file.',
  u2t: 'Trim and frame',
  u2b: 'Drag the green handles to set the start and end, move the **1:1 crop** box and click **Calculate options** to see which resolution and fps fit in the 1 MB limit.',
  u3t: 'Create and send',
  u3b: 'Add pack and author if you want, click **Create and send** and review the preview. WhatsApp shows a sound icon on the sticker.',
  u4t: 'Use it on your phone',
  u4b: 'Send the sticker to **Message yourself**. On your phone, long press → **Favorite**, and use it from the sticker tray in any chat.',
  limitsTitle: 'Before you start',
  l1: '**Yes:** desktop Chrome, Edge or Brave with WhatsApp Web.',
  l2: '**No:** Safari, Firefox or mobile browsers.',
  l3: 'The sticker limit is **1 MB**; the options table tells you what fits.',
  l4: 'The recipient needs a WhatsApp version that can play sound stickers.',
  l5: 'In the WhatsApp app, sound stickers last up to **10 seconds**. With the extension you can go beyond that: the longer it is, the lower the resolution and fps needed to fit **1 MB**.',
  notice: '**Unofficial** project: it uses internal WhatsApp Web features that may change. WhatsApp terms do not authorize third-party tools; use it at your own risk.',
  faq: 'Frequently asked questions',
  faq1q: 'Why can’t I do it from my phone?',
  faq1a: 'WhatsApp only lets you create sound stickers from its own editor, and that feature is enabled per account. The extension uses WhatsApp Web’s protocol to send the sticker and audio together; that requires a desktop Chromium browser.',
  faq2q: 'What about the MP4 with audio the web used to generate?',
  faq2a: 'It was the source for Android’s official path, but if your account has no sound button, WhatsApp turns it into a silent sticker. That is why the web now sends you straight to the extension, which does work.',
  faq3q: 'Can it be used on iPhone?',
  faq3a: 'Not to create the sticker. You can receive and play sound stickers, but creating them from Safari or iOS is not supported.',
  footerText: 'SoundSticker · sound stickers for WhatsApp Web',
  privacy: 'Privacy',
  github: 'GitHub',
  title: 'SoundSticker · sound stickers for WhatsApp Web',
}

export const STRINGS = { es, en }

export type Key = keyof typeof es

function detect(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'es' || saved === 'en') return saved
  } catch { /* ignore */ }
  return (navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en'
}

export function useI18n() {
  const [lang, setLangState] = useState<Lang>(detect)

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = STRINGS[lang].title
  }, [lang])

  const setLang = (value: Lang) => {
    setLangState(value)
    try { localStorage.setItem(KEY, value) } catch { /* ignore */ }
  }

  const t = (key: Key) => STRINGS[lang][key] ?? es[key] ?? key

  return { lang, setLang, t }
}
