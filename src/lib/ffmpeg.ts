import { FFmpeg } from '@ffmpeg/ffmpeg'

export type LogHandler = (message: string) => void
export type ProgressHandler = (progress: number, time: number) => void

// El core single-thread no necesita SharedArrayBuffer, así que funciona
// en GitHub Pages y en la PWA sin headers especiales.
const asset = (name: string) => {
  const base = import.meta.env.BASE_URL || './'
  return new URL(`${base}ffmpeg/${name}`, document.baseURI).href
}

let instance: FFmpeg | null = null
let pending: Promise<FFmpeg> | null = null
const logHandlers = new Set<LogHandler>()
const progressHandlers = new Set<ProgressHandler>()

export function onFFmpegLog(handler: LogHandler): () => void {
  logHandlers.add(handler)
  return () => logHandlers.delete(handler)
}

export function onFFmpegProgress(handler: ProgressHandler): () => void {
  progressHandlers.add(handler)
  return () => progressHandlers.delete(handler)
}

export function getFFmpeg(): Promise<FFmpeg> {
  if (instance?.loaded) return Promise.resolve(instance)
  if (pending) return pending

  const ffmpeg = new FFmpeg()
  ffmpeg.on('log', ({ message }) => {
    for (const handler of logHandlers) handler(message)
  })
  ffmpeg.on('progress', ({ progress, time }) => {
    for (const handler of progressHandlers) handler(progress, time)
  })

  pending = ffmpeg
    .load({
      coreURL: asset('ffmpeg-core.js'),
      wasmURL: asset('ffmpeg-core.wasm'),
      classWorkerURL: asset('worker.js'),
    })
    .then(() => {
      instance = ffmpeg
      return ffmpeg
    })
    .finally(() => {
      pending = null
    })

  return pending
}
