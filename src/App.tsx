import { useEffect, useState, type ReactNode } from 'react'
import './styles.css'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function Mark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 10v4" />
      </svg>
    </span>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="step">
      <span className="step-num">{n}</span>
      <div>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </li>
  )
}

export default function App() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const onInstall = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onInstall)
    return () => window.removeEventListener('beforeinstallprompt', onInstall)
  }, [])

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <Mark />
          <div>
            <h1>SoundSticker</h1>
            <p>Stickers con sonido para WhatsApp Web</p>
          </div>
        </div>
        {installEvent && (
          <button className="button ghost small" onClick={() => void install()}>Instalar web</button>
        )}
      </header>

      <main>
        <section className="hero card">
          <span className="eyebrow">Extensión para Chrome · Edge · Brave</span>
          <h2>Tu video se convierte en un <em>sticker con sonido</em></h2>
          <p className="lead">
            Instalá la extensión en la computadora, elegí un video y enviá el sticker desde
            WhatsApp Web. El audio viaja dentro del mismo mensaje: se procesa en tu navegador
            y nada se sube a un servidor de terceros.
          </p>
          <a className="button primary wide download" href="./soundsticker-extension.zip" download>
            Descargar extensión · ZIP
          </a>
          <p className="hint">Chrome, Edge o Brave de escritorio · Windows, macOS y Linux · gratis</p>
        </section>

        <section className="card" aria-labelledby="install-title">
          <h2 id="install-title">Instalación en 4 pasos</h2>
          <ol className="steps">
            <Step n={1} title="Descargá y descomprimí">
              Guardá el ZIP y extraelo en una carpeta permanente, por ejemplo
              <code> Documentos/soundsticker-extension</code>. No la borres ni la muevas
              después: el navegador carga la extensión desde ahí.
            </Step>
            <Step n={2} title="Activá el modo desarrollador">
              En Chrome o Edge abrí <code>chrome://extensions</code> (o
              <code> edge://extensions</code>) y activá <strong>Modo de desarrollador</strong>
              arriba a la derecha.
            </Step>
            <Step n={3} title="Cargá la extensión">
              Tocá <strong>Cargar extensión sin empaquetar</strong> y elegí la carpeta que
              contiene <code>manifest.json</code>.
            </Step>
            <Step n={4} title="Listo para usar">
              Abrí <a href="https://web.whatsapp.com" target="_blank" rel="noopener noreferrer">web.whatsapp.com</a>,
              entrá al chat y tocá el ícono verde de SoundSticker en la barra del navegador.
              Si la pestaña ya estaba abierta, recargala con F5.
            </Step>
          </ol>
        </section>

        <section className="card" aria-labelledby="use-title">
          <h2 id="use-title">Cómo crear tu sticker con sonido</h2>
          <ol className="steps">
            <Step n={1} title="Elegí el video">
              La pestaña <strong>Video</strong> usa el sonido original del clip. También podés
              combinar una imagen o un GIF con un audio aparte desde las otras pestañas.
            </Step>
            <Step n={2} title="Recortá y encuadrá">
              Arrastrá las asas verdes para marcar inicio y fin, mové el recuadro de
              <strong> Recorte 1:1</strong> y tocá <strong>Calcular opciones</strong> para ver qué
              resolución y fps caben en el límite de 1 MB.
            </Step>
            <Step n={3} title="Creá y enviá">
              Agregá paquete y autor si querés, tocá <strong>Crear y enviar</strong> y revisá la
              vista previa. WhatsApp muestra un ícono de sonido en el sticker.
            </Step>
            <Step n={4} title="Usalo en el celular">
              Enviá el sticker a <strong>Mensaje a ti mismo</strong>. En el teléfono, mantener
              presionado → <strong>Favorito</strong>, y usalo desde la bandeja en cualquier chat.
            </Step>
          </ol>
        </section>

        <section className="card limits" aria-labelledby="limits-title">
          <h2 id="limits-title">Antes de empezar</h2>
          <ul>
            <li><strong>Sí:</strong> Chrome, Edge o Brave de escritorio con WhatsApp Web.</li>
            <li><strong>No:</strong> Safari, Firefox ni navegadores de celular.</li>
            <li>El límite del sticker es <strong>1 MB</strong>; la tabla de opciones te dice qué cabe.</li>
            <li>Quien recibe necesita una versión de WhatsApp que reproduzca stickers con sonido.</li>
          </ul>
          <div className="notice">
            <span aria-hidden="true">!</span>
            <p>
              Proyecto <strong>no oficial</strong>: usa funciones internas de WhatsApp Web que
              pueden cambiar. Las condiciones de WhatsApp no autorizan herramientas de terceros;
              usalo bajo tu responsabilidad. Código adaptado de WA-audio-stickers bajo licencia
              <strong> PolyForm Noncommercial</strong> (no comercial).
            </p>
          </div>
        </section>

        <details className="faq card">
          <summary>Preguntas frecuentes</summary>
          <h3>¿Por qué no puedo hacerlo desde el celular?</h3>
          <p>
            WhatsApp solo permite crear stickers con sonido desde su editor, y esa función se
            habilita por cuenta. La extensión usa el protocolo de WhatsApp Web para enviar el
            sticker y el audio juntos; eso requiere un navegador de escritorio con Chromium.
          </p>
          <h3>¿Y el MP4 con audio que generaba la web?</h3>
          <p>
            Era la fuente para el camino oficial de Android, pero si tu cuenta no tiene el botón
            de onda, WhatsApp lo convierte en sticker silencioso. Por eso la web ahora te lleva
            directo a la extensión, que es lo que sí funciona.
          </p>
          <h3>¿Se puede usar en iPhone?</h3>
          <p>
            No para crear el sticker. Podés recibir y escuchar stickers con sonido, pero la
            creación desde Safari o iOS no está soportada.
          </p>
        </details>
      </main>

      <footer>
        <span>SoundSticker · sticker con sonido para WhatsApp Web</span>
        <span>
          <a href="./privacy.html">Privacidad</a> ·{' '}
          <a href="https://github.com/LuKDaa/sticker-sound" target="_blank" rel="noopener noreferrer">GitHub</a>
        </span>
      </footer>
    </div>
  )
}
