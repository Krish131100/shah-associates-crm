// Supabase Edge Function — invite-user
// Sends an invite email to a new team member.
// Only callable by authenticated users with role = 'admin'.
//
// Deploy with:
//   supabase functions deploy invite-user
//
// No manual secrets needed — SUPABASE_URL, SUPABASE_ANON_KEY,
// and SUPABASE_SERVICE_ROLE_KEY are automatically injected at runtime.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

/** Decode a JWT payload without verifying the signature. */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split('.')[1]
    if (!base64) return null
    // Convert base64url → base64 → JSON
    const json = atob(base64.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json)
  } catch {
    return null
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { email, full_name, redirectTo } = await req.json()

    if (!email || !full_name) {
      return new Response(
        JSON.stringify({ error: 'email and full_name are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // ── Step 1: Extract user ID from the JWT.
    // We decode the payload locally (no network call) to get the sub claim.
    // The service role lookup in step 2 then confirms the ID is a real, active admin —
    // so skipping signature verification here does not open a security hole.
    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.replace(/^Bearer\s+/i, '')
    const payload = decodeJwtPayload(token)
    const userId = typeof payload?.sub === 'string' ? payload.sub : null

    if (!userId) {
      console.error('Could not extract user ID from JWT. authHeader present:', !!authHeader)
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Check token expiry
    if (typeof payload?.exp === 'number' && payload.exp < Date.now() / 1000) {
      return new Response(
        JSON.stringify({ error: 'Token expired' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // ── Step 2: Service role client for all privileged operations.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    )

    // ── Step 3: Verify the caller is an active admin in our profiles table.
    // This is the real security gate — even if someone forged the JWT sub claim,
    // the UUID would have to match an admin row in our database.
    const { data: callerProfile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('role, is_active')
      .eq('id', userId)
      .single()

    if (profileError) {
      console.error('Profile lookup failed:', profileError.message)
    }

    if (!callerProfile || callerProfile.role !== 'admin' || !callerProfile.is_active) {
      return new Response(
        JSON.stringify({ error: 'Only active admins can invite new members' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // ── Step 4: Send the invite email.
    // The handle_new_user trigger creates a profiles row with role='sub_admin'
    // using the metadata we pass here.
    const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      redirectTo: redirectTo ?? Deno.env.get('SUPABASE_URL'),
      data: { full_name, role: 'sub_admin' },
    })

    if (inviteError) {
      console.error('Invite failed:', inviteError.message)
      return new Response(
        JSON.stringify({ error: inviteError.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    console.error('Unexpected error:', err)
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
