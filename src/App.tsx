import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useAppStore } from '@/store/useStore'
import { AppLayout, CleanLayout } from '@/components/layout/AppLayout'
import { Spinner } from '@/components/ui/Spinner'

// Lazy-loaded pages for code splitting
const Login           = lazy(() => import('./pages/Login'))
const Hub             = lazy(() => import('./pages/Hub'))
const Projects        = lazy(() => import('./pages/Projects'))
const ProjectDetail   = lazy(() => import('./pages/ProjectDetail'))
const PhaseDetail     = lazy(() => import('./pages/PhaseDetail'))
const AddTransaction  = lazy(() => import('./pages/AddTransaction'))
const ClientView      = lazy(() => import('./pages/ClientView'))
const SlugRedirect    = lazy(() => import('./pages/SlugRedirect'))
const Settings        = lazy(() => import('./pages/Settings'))

function AppRoutes() {
  useAuth() // Initialises auth listener
  const { user, loading } = useAppStore()

  if (loading) {
    return <Spinner fullScreen label="Chargement…" />
  }

  return (
    <Suspense fallback={<Spinner fullScreen />}>
      <Routes>
        {/* Public routes */}
        <Route element={<CleanLayout />}>
          <Route path="/login"         element={<Login />} />
          <Route path="/client/:token" element={<ClientView />} />
          <Route path="/s/:slug"       element={<SlugRedirect />} />
        </Route>

        {/* Protected app routes */}
        <Route element={<AppLayout />}>
          <Route index                                              element={user ? <Hub /> : <Navigate to="/login" replace />} />
          <Route path="/projects"                                   element={<Projects />} />
          <Route path="/project/:id"                               element={<ProjectDetail />} />
          <Route path="/project/:id/phase/:phaseId"                element={<PhaseDetail />} />
          <Route path="/project/:id/add"                           element={<AddTransaction />} />
          <Route path="/settings"                                   element={<Settings />} />
          <Route path="/archive"                                    element={<Projects />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
