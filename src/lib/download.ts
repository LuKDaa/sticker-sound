export type ShareResult = 'shared' | 'cancelled' | 'downloaded'

/** true solo en contexto seguro con Web Share API para archivos. */
export function nativeFileSharingAvailable(): boolean {
  if (!isSecureContext) return false
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false
  try {
    return navigator.canShare({ files: [new File(['x'], 'x.txt', { type: 'text/plain' })] })
  } catch {
    return false
  }
}

export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

/**
 * Comparte el MP4 si el navegador lo permite. Si no (por ejemplo, al abrir la
 * PWA por http:// desde el celular), descarga el archivo para poder compartirlo
 * desde Descargas/Galería, y devuelve un resultado visible para el usuario.
 */
export async function shareBlob(blob: Blob, filename: string): Promise<ShareResult> {
  const file = new File([blob], filename, { type: blob.type })
  const canShare =
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })

  if (canShare) {
    try {
      await navigator.share({ files: [file], title: 'Sticker con sonido' })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Otros errores: caemos a la descarga.
    }
  }

  saveBlob(blob, filename)
  return 'downloaded'
}
