export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          password_hash: string
          full_name: string | null
          role: 'user' | 'admin'
          two_factor_secret: string | null
          two_factor_enabled: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          password_hash: string
          full_name?: string | null
          role?: 'user' | 'admin'
          two_factor_secret?: string | null
          two_factor_enabled?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          password_hash?: string
          full_name?: string | null
          role?: 'user' | 'admin'
          two_factor_secret?: string | null
          two_factor_enabled?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      gpt_accounts: {
        Row: {
          account_id: string
          platform: string
          game_name: string
          email: string
          password: string
          website: string | null
          authenticator_code: string | null
          notes: string | null
          status: 'active' | 'inactive'
          created_at: string
          updated_at: string
        }
        Insert: {
          account_id?: string
          platform: string
          game_name: string
          email: string
          password: string
          website?: string | null
          authenticator_code?: string | null
          notes?: string | null
          status?: 'active' | 'inactive'
          created_at?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          platform?: string
          game_name?: string
          email?: string
          password?: string
          website?: string | null
          authenticator_code?: string | null
          notes?: string | null
          status?: 'active' | 'inactive'
          created_at?: string
          updated_at?: string
        }
      }
      referral_codes: {
        Row: {
          code_id: string
          code: string
          game: string
          max_uses: number
          current_uses: number
          expiry_date: string | null
          status: 'active' | 'used' | 'cancelled'
          created_at: string
          updated_at: string
        }
        Insert: {
          code_id?: string
          code: string
          game: string
          max_uses: number
          current_uses?: number
          expiry_date?: string | null
          status?: 'active' | 'used' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
        Update: {
          code_id?: string
          code?: string
          game?: string
          max_uses?: number
          current_uses?: number
          expiry_date?: string | null
          status?: 'active' | 'used' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
      }
      code_assignments: {
        Row: {
          assignment_id: string
          code_id: string
          account_id: string
          qr_code_used: boolean
          secret_key_revealed: boolean
          secret_key_revealed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          assignment_id?: string
          code_id: string
          account_id: string
          qr_code_used?: boolean
          secret_key_revealed?: boolean
          secret_key_revealed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          assignment_id?: string
          code_id?: string
          account_id?: string
          qr_code_used?: boolean
          secret_key_revealed?: boolean
          secret_key_revealed_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      daily_code_limit: {
        Row: {
          limit_id: string
          user_id: string
          account_id: string
          claimed_date: string
          created_at: string
        }
        Insert: {
          limit_id?: string
          user_id: string
          account_id: string
          claimed_date?: string
          created_at?: string
        }
        Update: {
          limit_id?: string
          user_id?: string
          account_id?: string
          claimed_date?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
