import { fetchFile } from '@ffmpeg/util'
import type { FFmpeg } from '@ffmpeg/ffmpeg'
import { onFFmpegLog } from './ffmpeg'

export const MAX_SECONDS = 5
export const OUTPUT_SIZE = 512

const VIDEO_EXTENSIONS = ['mp4', 'mov', 'm4v', 'webm', 'mkv', 'avi']

export function inputName(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return VIDEO_EXTENSIONS.includes(ext) ? `input.${ext}` : 'input.mp4'
}

export interface ProbeResult {
  hasVideo: boolean
  hasAudio: boolean
  logs: string[]
}

/** Lee los streams del archivo. `ffmpeg -i` termina con código 1: eso es esperado. */
export async function probeStreams(ffmpeg: FFmpeg, input: string): Promise<ProbeResult> {
  const logs: string[] = []
  const off = onFFmpegLog((message) => logs.push(message))
  try {
    await ffmpeg.exec(['-hide_banner', '-i', input])
  } catch {
    // Sin argumentos de salida ffmpeg siempre devuelve error. Nos interesan los logs.
  } finally {
    off()
  }
  return {
    hasVideo: logs.some((line) => /Stream #.*Video:/i.test(line)),
    hasAudio: logs.some((line) => /Stream #.*Audio:/i.test(line)),
    logs,
  }
}

/** Media potencia del rango elegido, en dB. Null si no se pudo medir. */
export async function measureVolume(
  ffmpeg: FFmpeg,
  input: string,
  start: number,
  duration: number,
): Promise<number | null> {
  const logs: string[] = []
  const off = onFFmpegLog((message) => logs.push(message))
  try {
    await ffmpeg.exec([
      '-hide_banner',
      '-ss', String(start),
      '-i', input,
      '-t', String(duration),
      '-map', '0:a:0',
      '-af', 'volumedetect',
      '-f', 'null', '-',
    ])
  } catch {
    return null
  } finally {
    off()
  }
  const match = logs.join('\n').match(/mean_volume:\s*(-?[\d.]+)\s*dB/i)
  return match ? Number(match[1]) : null
}

export interface ConvertOptions {
  start: number
  duration: number
}

/**
 * Genera el MP4 que WhatsApp usa como fuente de sticker con sonido:
 * 512x512, H.264 y AAC, como máximo 5 segundos, con la pista de audio original.
 */
export async function convertToSticker(
  ffmpeg: FFmpeg,
  input: string,
  { start, duration }: ConvertOptions,
): Promise<{ blob: Blob; logs: string[] }> {
  const output = 'sticker.mp4'
  const logs: string[] = []
  const off = onFFmpegLog((message) => logs.push(message))

  const code = await ffmpeg.exec([
    '-hide_banner',
    '-y',
    '-ss', String(start),
    '-i', input,
    '-t', String(Math.min(duration, MAX_SECONDS)),
    '-map', '0:v:0',
    '-map', '0:a:0',
    '-vf', [
      `scale=${OUTPUT_SIZE}:${OUTPUT_SIZE}:force_original_aspect_ratio=increase`,
      `crop=${OUTPUT_SIZE}:${OUTPUT_SIZE}`,
      'setsar=1',
      'fps=24',
      'format=yuv420p',
    ].join(','),
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '24',
    '-profile:v', 'baseline',
    '-level', '3.0',
    '-c:a', 'aac',
    '-b:a', '64k',
    '-ac', '1',
    '-ar', '48000',
    '-af', 'apad',
    '-shortest',
    '-movflags', '+faststart',
    output,
  ])
  off()

  if (code !== 0) {
    throw new Error(`ffmpeg terminó con código ${code}. ${logs.slice(-6).join(' ')}`)
  }

  const data = await ffmpeg.readFile(output)
  if (typeof data === 'string') throw new Error('Salida de video inesperada')
  const bytes = new Uint8Array(data)
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  return { blob: new Blob([buffer], { type: 'video/mp4' }), logs }
}

export async function writeInput(ffmpeg: FFmpeg, file: File, input: string): Promise<void> {
  await ffmpeg.writeFile(input, await fetchFile(file))
}
