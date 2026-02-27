import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Eye, EyeOff, Building2 } from 'lucide-react'
import { supabase } from '@/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Mode = 'signin' | 'signup'

export default function LoginPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('signin')
  const [loading, setLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [showConfirmPw, setShowConfirmPw] = useState(false)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const switchMode = (next: Mode) => {
    setMode(next)
    setFullName('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setEmailSent(false)
    setShowPw(false)
    setShowConfirmPw(false)
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      toast.error(error.message)
      setLoading(false)
    } else {
      navigate('/')
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.')
      return
    }
    setLoading(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } },
    })
    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }
    if (data.session) {
      navigate('/')
    } else {
      setEmailSent(true)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* ── Left branding panel (desktop only) ── */}
      <div className="hidden lg:flex lg:w-[42%] flex-col justify-between p-10 relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800">
        {/* Decorative circles */}
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/5 pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full border border-white/10 pointer-events-none" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm">
            <Building2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-white font-semibold text-base leading-tight">Shah &amp; Associates</p>
            <p className="text-indigo-200 text-xs leading-tight">Practice Management</p>
          </div>
        </div>

        {/* Center copy */}
        <div className="relative space-y-7">
          <div className="space-y-3">
            <h1 className="text-[2rem] font-bold text-white leading-snug">
              Manage your practice<br />with confidence
            </h1>
            <p className="text-indigo-200 text-sm leading-relaxed max-w-[17rem]">
              All your clients, services, time tracking, fees, and compliance tasks — unified in one place.
            </p>
          </div>

          <ul className="space-y-2.5">
            {[
              'Client & service management',
              'Billable time tracking',
              'Fee payment monitoring',
              'Recurring task compliance',
            ].map((f) => (
              <li key={f} className="flex items-center gap-2.5">
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-indigo-400/30 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-200" />
                </span>
                <span className="text-indigo-100 text-sm">{f}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <p className="relative text-indigo-300/70 text-xs">
          &copy; {new Date().getFullYear()} Shah &amp; Associates. Internal use only.
        </p>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-600">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Shah &amp; Associates</p>
              <p className="text-xs text-gray-400">Practice Management</p>
            </div>
          </div>

          {emailSent ? (
            /* ── Email confirmation sent ── */
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Check your email</h2>
                <p className="mt-2 text-sm text-gray-500 leading-relaxed">
                  We sent a confirmation link to{' '}
                  <span className="font-medium text-gray-800">{email}</span>.
                  Click it to activate your account.
                </p>
              </div>
              <Button variant="outline" onClick={() => switchMode('signin')} className="w-full h-11">
                Back to sign in
              </Button>
            </div>
          ) : (
            <div className="space-y-7">
              {/* Heading */}
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {mode === 'signin' ? 'Welcome back' : 'Create account'}
                </h2>
                <p className="mt-1.5 text-sm text-gray-500">
                  {mode === 'signin'
                    ? 'Sign in to your practice management account'
                    : 'Set up your team account to get started'}
                </p>
              </div>

              {/* ── Sign in form ── */}
              {mode === 'signin' ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-gray-700 text-xs font-semibold uppercase tracking-wide">
                      Email address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      autoFocus
                      className="h-11 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-gray-700 text-xs font-semibold uppercase tracking-wide">
                      Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPw ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                        className="h-11 text-sm pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(!showPw)}
                        tabIndex={-1}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full h-11 text-sm font-medium" disabled={loading}>
                    {loading ? 'Signing in…' : 'Sign in'}
                  </Button>
                </form>
              ) : (
                /* ── Sign up form ── */
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="full-name" className="text-gray-700 text-xs font-semibold uppercase tracking-wide">
                      Full name
                    </Label>
                    <Input
                      id="full-name"
                      type="text"
                      placeholder="Smit Shah"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      required
                      autoFocus
                      className="h-11 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email" className="text-gray-700 text-xs font-semibold uppercase tracking-wide">
                      Email address
                    </Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      className="h-11 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-password" className="text-gray-700 text-xs font-semibold uppercase tracking-wide">
                      Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="signup-password"
                        type={showPw ? 'text' : 'password'}
                        placeholder="Min. 6 characters"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                        minLength={6}
                        className="h-11 text-sm pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(!showPw)}
                        tabIndex={-1}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-password" className="text-gray-700 text-xs font-semibold uppercase tracking-wide">
                      Confirm password
                    </Label>
                    <div className="relative">
                      <Input
                        id="confirm-password"
                        type={showConfirmPw ? 'text' : 'password'}
                        placeholder="Repeat password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        required
                        minLength={6}
                        className="h-11 text-sm pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw(!showConfirmPw)}
                        tabIndex={-1}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full h-11 text-sm font-medium" disabled={loading}>
                    {loading ? 'Creating account…' : 'Create account'}
                  </Button>
                </form>
              )}

              {/* Mode toggle link */}
              <p className="text-center text-sm text-gray-500">
                {mode === 'signin' ? (
                  <>
                    Need an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
                    >
                      Create one
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
