-- ============================================================
-- Phase 10 Migration: Team Management — Role System Update
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================
--
-- This migration renames the roles:
--   'owner'  → 'admin'
--   'member' → 'sub_admin'
--
-- The profiles table must be empty before running this
-- (you said you deleted existing profiles — good).
-- ============================================================


-- Step 1: Drop the old role constraint
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Step 2: Add new constraint with updated role names
ALTER TABLE profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('admin', 'sub_admin'));

-- Step 3: Update the default role for new users
ALTER TABLE profiles ALTER COLUMN role SET DEFAULT 'sub_admin';

-- Step 4: Update the trigger function to use new role names
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'role', 'sub_admin')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

-- ============================================================
-- DONE. Verify by running:
--   SELECT column_name, column_default, check_clause
--   FROM information_schema.columns c
--   JOIN information_schema.check_constraints cc
--     ON cc.constraint_name LIKE '%role%'
--   WHERE c.table_name = 'profiles' AND c.column_name = 'role';
-- ============================================================
