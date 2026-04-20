/**
 * Convertit un numéro de téléphone tunisien en email interne
 * pour l'auth Supabase (email+password sans OTP)
 *
 * Ex: "12 345 678" → "+21612345678@arch.app"
 */
const DOMAIN = 'arch.app'

export function phoneToEmail(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  // Ajouter indicatif +216 si pas présent
  const normalized = digits.startsWith('216')
    ? digits
    : digits.startsWith('0')
      ? '216' + digits.slice(1)
      : '216' + digits
  return `+${normalized}@${DOMAIN}`
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^216/, '')
  // Format: XX XXX XXX
  return digits.replace(/(\d{2})(\d{3})(\d{3})/, '$1 $2 $3')
}

export function isValidTunisianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '').replace(/^216/, '')
  return /^[2-9]\d{7}$/.test(digits)
}
