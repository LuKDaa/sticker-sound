import { useCallback, useEffect, useRef, useState } from 'react'
import type { FFmpeg } from '@ffmpeg/ffmpeg'
import { getFFmpeg, onFFmpegLog, onFFmpegProgress } from './lib/ffmpeg'
import {
  MAX_SECONDS,
  convertToSticker,
  inputName,
  measureVolume,
  probeStreams,
  writeInput,
} from './lib/video'
import { nativeFileSharingAvailable, saveBlob, shareBlob } from './lib/download'
import CropStage, { type CropValue, type SourceSize } from './components/CropStage'
import './styles.css'

type Phase = 'idle' | 'preparing' | 'ready' | 'converting' | 'done' | 'error'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function parseDuration(logs: string[]): number | null {
  const match = logs.join('\n').match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null
}

function formatTime(seconds: number): string {
  const s = Math.max(0, seconds)
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

function Stepper({ phase }: { phase: Phase }) {
  const current = phase === 'idle' ? 1 : phase === 'done' ? 3 : phase === 'error' ? 1 : 2
  const steps = ['Video', 'Ajustes', 'Listo']
  return (
    <ol className="stepper" aria-label="Progreso">
      {steps.map((label, index) => {
        const n = index + 1
        return (
          <li key={label} className={n === current ? 'active' : n < current ? 'done' : ''}>
            <span className="step-dot">{n < current ? '✓' : n}</span>
            <span>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

function Guide() {
  return (
    <section className="guide card" aria-labelledby="guide-title">
      <h2 id="guide-title">Cómo pasarlo a WhatsApp</h2>
      <p className="muted">
        WhatsApp no permite agregarle audio a un sticker desde una app externa. Lo que generamos
        acá es el <strong>MP4 con audio</strong> que WhatsApp usa como fuente cuando la función
        está activa en tu cuenta.
      </p>
      <ol className="guide-steps">
        <li>
          <strong>Guardá el MP4</strong> en la galería del teléfono (o descargalo desde el navegador).
        </li>
        <li>
          En WhatsApp, abrí un chat → ícono de stickers → <strong>Crear sticker</strong> → elegí el video.
        </li>
        <li>
          Si aparece el <strong>botón de onda</strong> en el editor, tocá <strong>Sonido original</strong> y enviá.
        </li>
      </ol>
      <div className="notice">
        <span aria-hidden="true">!</span>
        <p>
          <strong>Sin el botón de sonido no hay sticker con sonido.</strong> La función se habilita
          <strong> por cuenta</strong> (beta de Android 2.26.47.1+, desde noviembre 2026) y WhatsApp
          todavía no anunció disponibilidad general. Si al crear un sticker desde cualquier video no
          ves el ícono de onda, ninguna app puede agregárselo: habrá que esperar el rollout. StikSound
          tiene el mismo límite y su perfil de sticker sonoro nativo está deshabilitado.
        </p>
      </div>
      <div className="alternative">
        <strong>¿Querés un sticker con sonido ya mismo?</strong>
        <p>
          Usá la extensión <em>SoundSticker para WhatsApp Web</em> desde Chrome, Edge o Brave en la
          PC (carpeta <code>extension/</code> del repo). Crea el sticker con audio y envíalo a
          <strong> Mensaje a ti mismo</strong>; desde el celular lo podés favorecer y reutilizar en
          cualquier chat. Esa es la única forma que funciona hoy sin esperar el rollout.
        </p>
      </div>
    </section>
  )
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [sourceUrl, setSourceUrl] = useState<string | null>(null)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [videoDuration, setVideoDuration] = useState(0)
  const [sourceSize, setSourceSize] = useState<SourceSize>({ width: 0, height: 0 })
  const [crop, setCrop] = useState<CropValue>({ x: 0.5, y: 0.5, zoom: 1 })
  const [start, setStart] = useState(0)
  const [clipDuration, setClipDuration] = useState(MAX_SECONDS)
  const [progress, setProgress] = useState(0)
  const [shareNotice, setShareNotice] = useState<string | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const ffmpegRef = useRef<FFmpeg | null>(null)
  const inputRef = useRef('input.mp4')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const offLog = onFFmpegLog((message) => {
      setLogs((prev) => [...prev.slice(-120), message])
    })
    const offProgress = onFFmpegProgress((value) => {
      setProgress(Math.round(Math.min(1, Math.max(0, value)) * 100))
    })
    const onInstall = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setInstallEvent(null)
    window.addEventListener('beforeinstallprompt', onInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      offLog()
      offProgress()
      window.removeEventListener('beforeinstallprompt', onInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl)
      if (resultUrl) URL.revokeObjectURL(resultUrl)
    }
  }, [sourceUrl, resultUrl])

  const reset = useCallback(() => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    if (resultUrl) URL.revokeObjectURL(resultUrl)
    setPhase('idle')
    setError(null)
    setFile(null)
    setSourceUrl(null)
    setResultBlob(null)
    setResultUrl(null)
    setVideoDuration(0)
    setSourceSize({ width: 0, height: 0 })
    setCrop({ x: 0.5, y: 0.5, zoom: 1 })
    setStart(0)
    setClipDuration(MAX_SECONDS)
    setProgress(0)
    setLogs([])
    setShareNotice(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [sourceUrl, resultUrl])

  const handleFile = useCallback(async (candidate: File | undefined) => {
    if (!candidate) return
    reset()
    setFile(candidate)
    const url = URL.createObjectURL(candidate)
    setSourceUrl(url)
    setPhase('preparing')
    setLogs([])

    // Medidas del video para calcular el recorte. El visor lo vuelve a confirmar.
    const measureVideo = document.createElement('video')
    measureVideo.preload = 'metadata'
    measureVideo.src = url
    await new Promise<void>((resolve) => {
      const done = () => resolve()
      measureVideo.onloadedmetadata = done
      measureVideo.onerror = done
      setTimeout(done, 2000)
    })
    if (measureVideo.videoWidth && measureVideo.videoHeight) {
      setSourceSize({ width: measureVideo.videoWidth, height: measureVideo.videoHeight })
    }
    measureVideo.removeAttribute('src')

    try {
      const ffmpeg = await getFFmpeg()
      ffmpegRef.current = ffmpeg
      const name = inputName(candidate)
      inputRef.current = name
      await writeInput(ffmpeg, candidate, name)

      const probe = await probeStreams(ffmpeg, name)
      if (!probe.hasVideo) throw new Error('No encontré un stream de video en el archivo.')
      if (!probe.hasAudio) {
        throw new Error('Este video no tiene pista de audio. El sticker necesita el sonido original del video.')
      }

      const duration = parseDuration(probe.logs) ?? MAX_SECONDS
      const usable = Math.max(0.5, Math.min(MAX_SECONDS, duration))
      const volume = await measureVolume(ffmpeg, name, 0, usable)
      if (volume !== null && volume < -55) {
        throw new Error('El audio del video es prácticamente silencioso. Elegí un video con sonido audible.')
      }

      setVideoDuration(duration)
      setStart(0)
      setClipDuration(usable)
      setPhase('ready')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
      setPhase('error')
    }
  }, [reset])

  const handleFileRef = useRef(handleFile)
  useEffect(() => { handleFileRef.current = handleFile }, [handleFile])

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const item = Array.from(event.clipboardData?.items ?? []).find(
        (candidate) => candidate.type.startsWith('video/'),
      )
      const pasted = item?.getAsFile()
      if (pasted) {
        event.preventDefault()
        void handleFileRef.current(pasted)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  const handleConvert = useCallback(async () => {
    const ffmpeg = ffmpegRef.current
    if (!ffmpeg) return
    setPhase('converting')
    setProgress(0)
    try {
      const { blob } = await convertToSticker(ffmpeg, inputRef.current, {
        start,
        duration: clipDuration,
        crop: { ...crop, ...sourceSize },
      })
      setResultBlob(blob)
      setResultUrl(URL.createObjectURL(blob))
      setPhase('done')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
      setPhase('error')
    }
  }, [start, clipDuration, crop, sourceSize])

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  const maxStart = Math.max(0, videoDuration - 0.5)

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 10v4M22 12h0" />
            </svg>
          </span>
          <div>
            <h1>SoundSticker</h1>
            <p>Video → MP4 con audio para WhatsApp</p>
          </div>
        </div>
        {installEvent && (
          <button className="button ghost small" onClick={install}>Instalar app</button>
        )}
      </header>

      <main
        onDragOver={(event) => {
          if (phase === 'idle') {
            event.preventDefault()
            setDragging(true)
          }
        }}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void handleFile(event.dataTransfer.files[0])
        }}
      >
        <div className="privacy">
          <span className="dot" aria-hidden="true" />
          Todo se procesa en tu dispositivo. Ningún video se sube a un servidor.
        </div>

        <section className="card workbench">
          <Stepper phase={phase} />

          {phase === 'idle' && (
            <div className={`dropzone ${dragging ? 'dragging' : ''}`}>
              <span className="drop-icon" aria-hidden="true">▣</span>
              <h2>Cargá un video con sonido</h2>
              <p className="muted">MP4, MOV, WebM o MKV. Usamos el audio original del video.</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                hidden
                onChange={(event) => void handleFile(event.target.files?.[0])}
              />
              <button className="button primary" onClick={() => fileInputRef.current?.click()}>
                Elegir video
              </button>
              <p className="hint">Arrastralo a cualquier lado o pegalo con Ctrl+V. Máximo 5 s.</p>
            </div>
          )}

          {phase === 'preparing' && (
            <div className="status" role="status">
              <div className="spinner" aria-hidden="true" />
              <h2>Preparando el motor de video…</h2>
              <p className="muted">
                Primera vez: se descarga ~31 MB del convertidor. Después funciona sin conexión.
              </p>
            </div>
          )}

          {(phase === 'ready' || phase === 'converting' || phase === 'done') && (
            <div className="workspace">
              {sourceUrl && (
                <div className="preview-block">
                  <div className="preview-head">
                    <span className="chip">Fuente</span>
                    <span className="filename" title={file?.name}>{file?.name}</span>
                    <span className="chip subtle">{formatTime(videoDuration)}</span>
                    {sourceSize.width > 0 && (
                      <span className="chip subtle">{sourceSize.width}×{sourceSize.height}</span>
                    )}
                  </div>
                  <CropStage
                    src={sourceUrl}
                    start={start}
                    size={sourceSize}
                    crop={crop}
                    onChange={setCrop}
                    onSize={setSourceSize}
                  />
                  <div className="crop-controls">
                    <label className="field">
                      <span className="field-head"><span>Encuadre / zoom</span><strong>{crop.zoom.toFixed(1)}×</strong></span>
                      <input
                        type="range"
                        min={1}
                        max={4}
                        step={0.1}
                        value={crop.zoom}
                        disabled={phase === 'converting'}
                        onChange={(event) => {
                          const zoom = Number(event.target.value)
                          setCrop((current) => {
                            const width = sourceSize.width || 1
                            const height = sourceSize.height || 1
                            const halfX = Math.min(width, height) / zoom / (2 * width)
                            const halfY = Math.min(width, height) / zoom / (2 * height)
                            const clamp = (value: number, min: number, max: number) =>
                              Math.min(max, Math.max(min, value))
                            return {
                              zoom,
                              x: clamp(current.x, halfX, 1 - halfX),
                              y: clamp(current.y, halfY, 1 - halfY),
                            }
                          })
                        }}
                      />
                    </label>
                    <button
                      className="button ghost small"
                      disabled={phase === 'converting'}
                      onClick={() => setCrop({ x: 0.5, y: 0.5, zoom: 1 })}
                    >
                      Centrar
                    </button>
                  </div>
                  <p className="hint">Arrastrá el video para mover el recorte 1:1 que se exporta.</p>
                </div>
              )}

              {phase !== 'done' && (
                <div className="settings">
                  <label className="field">
                    <span className="field-head">
                      <span>Inicio</span>
                      <strong>{start.toFixed(1)} s</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={maxStart}
                      step={0.1}
                      value={Math.min(start, maxStart)}
                      disabled={phase === 'converting'}
                      onChange={(event) => setStart(Number(event.target.value))}
                    />
                  </label>

                  <div className="field">
                    <span className="field-head"><span>Duración</span><strong>{clipDuration.toFixed(1)} s</strong></span>
                    <div className="segmented" role="group" aria-label="Duración del sticker">
                      {[3, 4, 5].map((value) => {
                        const allowed = Math.min(value, Math.max(0.5, videoDuration))
                        return (
                          <button
                            key={value}
                            className={Math.abs(clipDuration - allowed) < 0.05 ? 'selected' : ''}
                            disabled={phase === 'converting' || videoDuration < 1}
                            onClick={() => setClipDuration(allowed)}
                          >
                            {value} s
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="audio-note">
                    <span aria-hidden="true">♪</span>
                    Audio original del video · 48 kHz mono · 512×512 · H.264 + AAC
                  </div>
                </div>
              )}

              {phase !== 'done' && (
                <div className="actions">
                  <button
                    className="button primary wide"
                    disabled={phase === 'converting'}
                    onClick={() => void handleConvert()}
                  >
                    {phase === 'converting' ? 'Generando…' : 'Crear sticker con sonido'}
                  </button>
                  <button className="button ghost" disabled={phase === 'converting'} onClick={reset}>
                    Cambiar video
                  </button>
                </div>
              )}

              {phase === 'converting' && (
                <div className="progress" aria-live="polite">
                  <div className="progress-track"><div style={{ width: `${progress}%` }} /></div>
                  <span>{progress}%</span>
                </div>
              )}

              {phase === 'done' && resultBlob && resultUrl && (
                <div className="result">
                  <div className="preview-head">
                    <span className="chip success">Listo</span>
                    <span className="filename">sticker-con-sonido.mp4</span>
                    <span className="chip subtle">{(resultBlob.size / 1024).toFixed(0)} KB</span>
                  </div>
                  <video className="preview result" src={resultUrl} controls playsInline />
                  <div className="actions">
                    <button className="button primary" onClick={() => saveBlob(resultBlob, 'sticker-con-sonido.mp4')}>
                      Descargar MP4
                    </button>
                    <button className="button ghost" onClick={async () => {
                      const result = await shareBlob(resultBlob, 'sticker-con-sonido.mp4')
                      setShareNotice(
                        result === 'shared'
                          ? 'Compartido.'
                          : result === 'cancelled'
                            ? 'Compartir cancelado.'
                            : 'Tu navegador no permite compartir archivos desde esta página (necesita HTTPS). Descargamos el MP4: compartilo desde Descargas o Galería.',
                      )
                    }}>
                      {nativeFileSharingAvailable() ? 'Compartir' : 'Descargar para compartir'}
                    </button>
                    <button className="button ghost" onClick={reset}>Otro video</button>
                  </div>
                  {shareNotice && <p className="share-notice" role="status">{shareNotice}</p>}
                </div>
              )}
            </div>
          )}

          {phase === 'error' && (
            <div className="error-box" role="alert">
              <span aria-hidden="true">!</span>
              <div>
                <h2>No se pudo generar el sticker</h2>
                <p>{error}</p>
              </div>
              <button className="button ghost" onClick={reset}>Probar con otro video</button>
            </div>
          )}

          {logs.length > 0 && (
            <details className="logs">
              <summary>Detalles técnicos ({logs.length})</summary>
              <pre>{logs.slice(-40).join('\n')}</pre>
            </details>
          )}
        </section>

        <Guide />
      </main>

      <footer>
        <span>SoundSticker · 5 s máximo · audio original</span>
        <span>ffmpeg.wasm · procesamiento local</span>
      </footer>
    </div>
  )
}
