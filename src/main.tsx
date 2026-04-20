import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Register service worker (PWA)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // vite-plugin-pwa auto-registers, but we handle updates here
    import('virtual:pwa-register').then(({ registerSW }) => {
      registerSW({
        onNeedRefresh() {
          // Could show a toast to the user offering to refresh
          console.info('[SW] New version available, refreshing…')
          window.location.reload()
        },
        onOfflineReady() {
          console.info('[SW] App ready for offline use.')
        },
      })
    }).catch(() => {
      // Dev mode without PWA plugin — safe to ignore
    })
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
