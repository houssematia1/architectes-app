/**
 * Image compression utility
 * Target: < 150 KB, max 1024px, JPEG output
 * Économise le stockage Supabase (1 GB free = ~7 000 photos à 150 KB)
 */
import imageCompression from 'browser-image-compression'

export interface CompressResult {
  file:         File
  originalKB:   number
  compressedKB: number
  preview:      string
}

const COMPRESSION_OPTIONS = {
  maxSizeMB:            0.15,   // 150 KB — reçus n'ont pas besoin de plus
  maxWidthOrHeight:     1024,   // suffisant pour lire un reçu
  useWebWorker:         true,
  fileType:             'image/jpeg' as const,
  initialQuality:       0.7,
  alwaysKeepResolution: false,
  preserveExif:         false,  // supprime GPS/EXIF (vie privée + poids)
}

export async function compressImage(file: File): Promise<CompressResult> {
  const originalKB = Math.round(file.size / 1024)

  // Compresser tout ce qui dépasse 100 KB
  if (file.size <= 100 * 1024) {
    return {
      file,
      originalKB,
      compressedKB: originalKB,
      preview: URL.createObjectURL(file),
    }
  }

  const compressed = await imageCompression(file, COMPRESSION_OPTIONS)

  // Si la compression a empiré les choses (rare), garder l'original
  const result = compressed.size < file.size ? compressed : file

  return {
    file:         result,
    originalKB,
    compressedKB: Math.round(result.size / 1024),
    preview:      URL.createObjectURL(result),
  }
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload  = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function base64ToFile(base64: string, filename: string): File {
  const [header, data] = base64.split(',')
  const mime = header.match(/:(.*?);/)?.[1] ?? 'image/jpeg'
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new File([bytes], filename, { type: mime })
}

export function revokePreview(url: string): void {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url)
}
