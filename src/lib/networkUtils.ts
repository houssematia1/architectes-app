/**
 * iOS Safari reports navigator.onLine = true even when offline.
 * Detect actual network failures by inspecting the error message.
 */
export function isOfflineError(err: unknown): boolean {
  if (!navigator.onLine) return true
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase()
  return (
    msg.includes('load failed') ||        // iOS Safari
    msg.includes('failed to fetch') ||    // Chrome / Android
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('fetch') && msg.includes('error')
  )
}
