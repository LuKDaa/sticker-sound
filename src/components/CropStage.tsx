import { useEffect, useRef, useState, type PointerEvent } from 'react'

export interface CropValue {
  x: number
  y: number
  zoom: number
}

export interface SourceSize {
  width: number
  height: number
}

interface Props {
  src: string
  start: number
  size: SourceSize
  crop: CropValue
  onChange: (crop: CropValue) => void
  onSize: (size: SourceSize) => void
}

/**
 * Visor 1:1 con el cuadro de recorte. El video se escala para cubrir el
 * cuadrado y se desplaza según crop.x / crop.y; el mismo valor se usa después
 * en el filtro `crop` de ffmpeg.
 */
export default function CropStage({ src, start, size, crop, onChange, onSize }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const dragRef = useRef<{ px: number; py: number; cx: number; cy: number } | null>(null)
  const [playing, setPlaying] = useState(false)

  const width = size.width || 1
  const height = size.height || 1
  const scale = Math.max(1 / width, 1 / height) * crop.zoom
  const videoWidthPct = width * scale * 100
  const videoHeightPct = height * scale * 100
  const leftPct = 50 - crop.x * videoWidthPct
  const topPct = 50 - crop.y * videoHeightPct

  const halfX = Math.min(width, height) / crop.zoom / (2 * width)
  const halfY = Math.min(width, height) / crop.zoom / (2 * height)
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.pause()
    setPlaying(false)
    if (Number.isFinite(start)) {
      try {
        video.currentTime = Math.max(0, Math.min(start, (video.duration || start) - 0.01))
      } catch {
        // Algunos archivos todavia no tienen metadata; se ignora.
      }
    }
  }, [start, src])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragRef.current = { px: event.clientX, py: event.clientY, cx: crop.x, cy: crop.y }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    const stage = stageRef.current
    if (!drag || !stage) return
    const rect = stage.getBoundingClientRect()
    const dx = (event.clientX - drag.px) / rect.width / (videoWidthPct / 100)
    const dy = (event.clientY - drag.py) / rect.height / (videoHeightPct / 100)
    onChange({
      ...crop,
      x: clamp(drag.cx - dx, halfX, 1 - halfX),
      y: clamp(drag.cy - dy, halfY, 1 - halfY),
    })
  }

  const endDrag = () => { dragRef.current = null }

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      void video.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    } else {
      video.pause()
      setPlaying(false)
    }
  }

  return (
    <div
      className="crop-stage"
      ref={stageRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <video
        ref={videoRef}
        src={src}
        muted
        playsInline
        preload="metadata"
        onLoadedMetadata={(event) => {
          const video = event.currentTarget
          if (video.videoWidth && video.videoHeight) {
            onSize({ width: video.videoWidth, height: video.videoHeight })
          }
        }}
        style={{
          width: `${videoWidthPct}%`,
          height: `${videoHeightPct}%`,
          left: `${leftPct}%`,
          top: `${topPct}%`,
        }}
      />
      <div className="crop-grid" aria-hidden="true"><span /><span /></div>
      <div className="crop-frame" aria-hidden="true" />
      <button
        type="button"
        className="crop-play"
        aria-label={playing ? 'Pausar vista previa' : 'Reproducir vista previa'}
        onClick={(event) => { event.stopPropagation(); togglePlay() }}
      >
        {playing ? '❚❚' : '▶'}
      </button>
    </div>
  )
}
