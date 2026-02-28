export interface Profile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'sub_admin'
  is_active: boolean
  created_at: string
}

export interface Client {
  id: string
  business_name: string
  client_code: string
  contact_person: string
  account_manager_id: string
  is_active: boolean
  created_at: string
  updated_at: string
  // joined
  account_manager?: Profile
}

export interface Service {
  id: string
  name: string
  description: string | null
  frequency: 'monthly' | 'yearly' | 'one_time'
  default_fee: number
  is_active: boolean
  created_at: string
}

export interface ClientService {
  id: string
  client_id: string
  service_id: string
  custom_fee: number | null
  is_active: boolean
  assigned_at: string
  // joined
  service?: Service
  client?: Client
}

export interface TimeEntry {
  id: string
  client_id: string
  service_id: string
  user_id: string
  date: string
  minutes: number
  notes: string | null
  created_at: string
  // joined
  client?: Client
  service?: Service
  profile?: Profile
}

export interface FeeRecord {
  id: string
  client_id: string
  service_id: string
  period_year: number
  period_month: number | null  // null = yearly service
  amount: number | null
  is_paid: boolean
  paid_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface TaskRecord {
  id: string
  client_id: string
  service_id: string
  period_year: number
  period_month: number | null  // null = yearly service
  is_done: boolean
  completed_by: string | null
  completed_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
}
