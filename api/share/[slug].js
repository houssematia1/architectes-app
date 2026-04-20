/**
 * Vercel Serverless Function: /api/share/:slug → /s/:slug
 *
 * Called by WhatsApp / social crawlers BEFORE JS executes.
 * Returns a server-rendered HTML page with OG meta tags,
 * then redirects real browsers to the actual client view.
 *
 * Env vars required in Vercel dashboard:
 *   VITE_SUPABASE_URL      — e.g. https://xxxx.supabase.co
 *   VITE_SUPABASE_ANON_KEY — public anon key
 *   VITE_APP_URL           — e.g. https://architectes-app.vercel.app
 */

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY
const APP_URL      = (process.env.VITE_APP_URL ?? '').startsWith('http://localhost')
  ? 'https://architectes-app.vercel.app'
  : (process.env.VITE_APP_URL ?? 'https://architectes-app.vercel.app')

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export default async function handler(req, res) {
  const slug = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug

  if (!slug || !SUPABASE_URL || !SUPABASE_KEY) {
    return res.redirect(302, '/')
  }

  try {
    const apiUrl = new URL(
      `/rest/v1/projects?share_slug=eq.${encodeURIComponent(slug)}&select=name,client_name,client_token&limit=1`,
      SUPABASE_URL
    ).toString()

    const resp = await fetch(apiUrl, {
      headers: {
        apikey:        SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Accept:        'application/json',
      },
    })

    const rows = resp.ok ? await resp.json() : []

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.redirect(302, '/')
    }

    const { name, client_name, client_token } = rows[0]

    const clientUrl = `${APP_URL}/client/${client_token}`
    const shareUrl  = `${APP_URL}/s/${slug}`
    const ogImage   = `${APP_URL}/icons/icon-512.png`
    const title     = `Suivi chantier — ${name}`
    const desc      = `Consultez l'avancement du chantier de ${client_name} : phases, finances et photos.`

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="robots" content="noindex, nofollow" />

  <!-- Open Graph (WhatsApp / Facebook / LinkedIn) -->
  <meta property="og:type"         content="website" />
  <meta property="og:url"          content="${esc(shareUrl)}" />
  <meta property="og:title"        content="${esc(title)}" />
  <meta property="og:description"  content="${esc(desc)}" />
  <meta property="og:image"        content="${esc(ogImage)}" />
  <meta property="og:image:width"  content="512" />
  <meta property="og:image:height" content="512" />
  <meta property="og:locale"       content="fr_FR" />
  <meta property="og:site_name"    content="Architectes App" />

  <!-- Twitter -->
  <meta name="twitter:card"        content="summary" />
  <meta name="twitter:title"       content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image"       content="${esc(ogImage)}" />

  <!-- Instant redirect for real browsers -->
  <meta http-equiv="refresh" content="0;url=${esc(clientUrl)}" />
  <link rel="canonical" href="${esc(shareUrl)}" />
</head>
<body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f8fafc;color:#334155">
  <script>window.location.replace(${JSON.stringify(clientUrl)})</script>
  <div style="text-align:center;padding:2rem">
    <p style="font-size:1.1rem;font-weight:600;margin-bottom:.5rem">${esc(title)}</p>
    <p style="font-size:.9rem;color:#64748b;margin-bottom:1.5rem">${esc(desc)}</p>
    <a href="${esc(clientUrl)}" style="background:#1e40af;color:#fff;padding:.75rem 1.5rem;border-radius:1rem;text-decoration:none;font-size:.9rem">
      Voir le chantier →
    </a>
  </div>
</body>
</html>`

    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    // Cache 60s sur CDN Vercel, stale 5min — bon compromis entre fraîcheur et perf
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300')
    return res.status(200).send(html)
  } catch {
    return res.redirect(302, '/')
  }
}
