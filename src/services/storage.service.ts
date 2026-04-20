import { supabase } from '@/lib/supabase'
import { compressImage } from '@/lib/imageCompression'

const BUCKET = 'receipts'
const MAX_RETRIES = 3

export const storageService = {
  /**
   * Compress and upload a receipt photo
   * Path: {companyId}/{projectId}/{uuid}.jpg
   */
  async uploadReceipt(
    companyId: string,
    projectId: string,
    file: File
  ): Promise<string> {
    // Compresser uniquement si > 300 KB (déjà compressé par PhotoCapture)
    const { file: compressed } = file.size > 300 * 1024
      ? await compressImage(file)
      : { file }

    const ext      = 'jpg'
    const filename = `${crypto.randomUUID()}.${ext}`
    const path     = `${companyId}/${projectId}/${filename}`

    let lastError: Error | null = null

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, compressed, {
          contentType:  'image/jpeg',
          cacheControl: '3600',
          upsert:       false,
        })

      if (!error) {
        return storageService.getPublicUrl(path)
      }

      lastError = new Error(error.message)

      // Storage quota exceeded — non-retryable
      if (error.message.includes('quota') || error.message.includes('size')) {
        throw new Error(`Stockage plein. Impossible d'uploader la photo : ${error.message}`)
      }

      // Brief pause before retry
      if (attempt < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, 500 * attempt))
      }
    }

    throw lastError ?? new Error('Échec upload photo')
  },

  getPublicUrl(path: string): string {
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
    return data.publicUrl
  },

  async deleteReceipt(url: string): Promise<void> {
    // Extract path from URL
    const match = url.match(/\/storage\/v1\/object\/public\/receipts\/(.+)/)
    if (!match) return

    const path = match[1]
    const { error } = await supabase.storage.from(BUCKET).remove([path])
    if (error) throw error
  },

  async listReceipts(companyId: string, projectId: string) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .list(`${companyId}/${projectId}`, {
        limit:  100,
        offset: 0,
      })

    if (error) throw error
    return data ?? []
  },
}
