/**
 * GET /api/project/:token
 * Retourne les données projet + company pour la ClientView.
 * Utilise le service_role côté serveur pour bypasser le RLS sur companies.
 */

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY // service_role, jamais exposé au client

export default async function handler(req, res) {
  const token = Array.isArray(req.query.token) ? req.query.token[0] : req.query.token

  if (!token || !SUPABASE_URL || !SUPABASE_KEY) {
    return res.status(400).json({ error: 'missing params' })
  }

  try {
    const url = `${SUPABASE_URL}/rest/v1/projects?client_token=eq.${encodeURIComponent(token)}&select=*,companies(name,logo_url,primary_color)&limit=1`

    const resp = await fetch(url, {
      headers: {
        apikey:        SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Accept:        'application/json',
      },
    })

    const rows = await resp.json()
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(404).json({ error: 'not found' })
    }

    res.setHeader('Cache-Control', 'no-store')
    return res.status(200).json(rows[0])
  } catch {
    return res.status(500).json({ error: 'server error' })
  }
}
