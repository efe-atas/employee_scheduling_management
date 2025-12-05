export type UserRole = 'employee' | 'admin'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: UserRole
  created_at: string
}

export interface Availability {
  id: string
  user_id: string
  week_start: string // Date in YYYY-MM-DD format (Monday of the week)
  day_of_week: number // 0-6, 0 = Monday
  start_time: string // Time in HH:MM format
  end_time: string // Time in HH:MM format
  created_at: string
}

export interface Shift {
  id: string
  user_id: string
  shift_date: string // Date in YYYY-MM-DD format
  start_time: string // Time in HH:MM format
  end_time: string // Time in HH:MM format
  notes: string | null
  created_at: string
  created_by: string
}

// Extended types with relations
export interface ShiftWithEmployee extends Shift {
  profiles: Profile
}

export interface AvailabilityWithEmployee extends Availability {
  profiles: Profile
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'created_at'>
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>
      }
      availability: {
        Row: Availability
        Insert: Omit<Availability, 'id' | 'created_at'>
        Update: Partial<Omit<Availability, 'id' | 'created_at'>>
      }
      shifts: {
        Row: Shift
        Insert: Omit<Shift, 'id' | 'created_at'>
        Update: Partial<Omit<Shift, 'id' | 'created_at'>>
      }
    }
    Views: {}
    Functions: {}
    Enums: {
      user_role: UserRole
    }
  }
}

