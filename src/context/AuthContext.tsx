import { createContext, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/supabase'
import type { Profile } from '@/types'

interface AuthContextType {
  session: Session | null
  profile: Profile | null
  loading: boolean
  isAdmin: boolean
  needsPasswordSetup: boolean
  clearPasswordSetup: () => void
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  profile: null,
  loading: true,
  isAdmin: false,
  needsPasswordSetup: false,
  clearPasswordSetup: () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  // Detect invite flow synchronously from URL hash before Supabase processes it.
  // Supabase processes the hash asynchronously (in getSession), so reading it here
  // in the useState initializer is safe — the hash is still present.
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.hash.slice(1))
      return params.get('type') === 'invite'
    } catch {
      return false
    }
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  // Fetch profile whenever session user changes
  useEffect(() => {
    if (!session?.user) {
      setProfile(null)
      return
    }

    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        setProfile(data)
        // Automatically sign out deactivated users
        if (data && !data.is_active) {
          supabase.auth.signOut()
        }
      })
  }, [session?.user?.id])

  const isAdmin = profile?.role === 'admin'

  return (
    <AuthContext.Provider value={{
      session,
      profile,
      loading,
      isAdmin,
      needsPasswordSetup,
      clearPasswordSetup: () => setNeedsPasswordSetup(false),
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
