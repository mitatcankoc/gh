// Database Type Definitions

export interface User {
  id: string; // UUID
  email: string;
  full_name: string | null;
  role: 'user' | 'admin';
  created_at: string;
  updated_at: string;
}

export interface GPTAccount {
  id: number;
  account_id: string;
  platform: string;
  game_name: string | null;
  email: string;
  password: string; // Encrypted
  authenticator_code: string; // Encrypted
  website: string | null;
  notes: string | null;
  store: string | null;
  status: 'active' | 'inactive' | 'assigned';
  verification_status: 'TOPT' | 'verified';
  created_at: string;
  updated_at: string;
}

export interface ReferralCode {
  id: number;
  code: string;
  game: string;
  max_uses: number;
  current_uses: number;
  expiry_date: string | null;
  status: 'active' | 'used' | 'expired' | 'cancelled';
  created_at: string;
  created_by: string | null; // UUID
}

export interface CodeAssignment {
  id: number;
  referral_code_id: number;
  gpt_account_id: number;
  user_id: string; // UUID
  assigned_at: string;
  qr_code_used: boolean;
  secret_key_revealed: boolean;
  secret_key_revealed_at: string | null;
  status: 'active' | 'completed' | 'cancelled';
}

export interface DailyCodeLimit {
  id: number;
  user_id: string; // UUID
  referral_code_id: number;
  date: string; // DATE format
  claimed: boolean;
  claimed_at: string | null;
}

// API Request/Response Types

export interface GetAccountsRequest {
  platform?: string;
  status?: string;
  game_name?: string;
  page?: number;
  limit?: number;
}

export interface GetAccountsResponse {
  accounts: GPTAccount[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CreateAccountRequest {
  account_id: string;
  platform: string;
  game_name?: string;
  email: string;
  password: string;
  authenticator_code: string;
  website?: string;
  notes?: string;
  store?: string;
}

export interface GetReferralCodesRequest {
  game?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface GetReferralCodesResponse {
  codes: ReferralCode[];
  total: number;
}

export interface CreateReferralCodeRequest {
  code?: string;
  game: string;
  max_uses: number;
  expiry_date?: string;
}

export interface CheckDailyLimitRequest {
  user_id: string;
  referral_code_id: number;
}

export interface CheckDailyLimitResponse {
  canClaim: boolean;
  lastClaimed?: string;
  message?: string;
}

export interface ClaimCodeRequest {
  user_id: string;
  referral_code_id: number;
  assignment_id: number;
}

export interface ClaimCodeResponse {
  success: boolean;
  qrCode?: string;
  secret?: string;
}

export interface CreateAssignmentRequest {
  referral_code_id: number;
  gpt_account_id: number;
  user_id?: string;
}

export interface ConfirmAssignmentRequest {
  qr_code_used?: boolean;
  secret_key_revealed?: boolean;
}

// Error Types

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
  };
}
