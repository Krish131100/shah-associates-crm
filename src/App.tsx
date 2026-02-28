import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import SetPasswordOverlay from '@/components/auth/SetPasswordOverlay'
import PageShell from '@/components/layout/PageShell'
import LoginPage from '@/pages/auth/LoginPage'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import ClientsPage from '@/pages/clients/ClientsPage'
import ClientDetailPage from '@/pages/clients/ClientDetailPage'
import ServicesPage from '@/pages/services/ServicesPage'
import TimeTrackingPage from '@/pages/time-tracking/TimeTrackingPage'
import FeesPage from '@/pages/fees/FeesPage'
import TasksPage from '@/pages/tasks/TasksPage'
import TeamPage from '@/pages/team/TeamPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
    },
  },
})

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading, needsPasswordSetup } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="text-muted-foreground text-sm">Loading…</span>
      </div>
    )
  }

  if (!session) return <Navigate to="/login" replace />

  // Invited user must set a password before accessing the app
  if (needsPasswordSetup) return <SetPasswordOverlay />

  return <>{children}</>
}

function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return null
  if (session) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route
              path="/login"
              element={<RedirectIfAuthed><LoginPage /></RedirectIfAuthed>}
            />
            <Route
              path="/"
              element={<RequireAuth><PageShell /></RequireAuth>}
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="clients" element={<ClientsPage />} />
              <Route path="clients/:id" element={<ClientDetailPage />} />
              <Route path="services" element={<ServicesPage />} />
              <Route path="time-tracking" element={<TimeTrackingPage />} />
              <Route path="fees" element={<FeesPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="team" element={<TeamPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
      <Toaster />
    </QueryClientProvider>
  )
}
