import { z } from 'zod';

/**
 * Email validation schema
 */
export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Invalid email format')
  .toLowerCase()
  .trim();

/**
 * Password validation schema
 * Requirements: At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(100, 'Password must not exceed 100 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

/**
 * Referral code validation schema
 */
export const referralCodeSchema = z
  .string()
  .length(8, 'Referral code must be exactly 8 characters')
  .regex(/^[A-Z0-9]+$/, 'Referral code must contain only uppercase letters and numbers')
  .optional();

/**
 * 2FA token validation schema
 */
export const twoFactorTokenSchema = z
  .string()
  .length(6, 'Token must be 6 digits')
  .regex(/^\d{6}$/, 'Token must contain only numbers');

/**
 * Login form validation schema
 */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  twoFactorToken: twoFactorTokenSchema.optional(),
});

/**
 * Registration form validation schema
 */
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  referralCode: referralCodeSchema,
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

/**
 * Account creation/edit validation schema
 */
export const accountSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  notes: z.string().max(500, 'Notes must not exceed 500 characters').optional(),
  tags: z.array(z.string()).max(10, 'Maximum 10 tags allowed').optional(),
});

/**
 * Account update validation schema (for editing existing accounts)
 */
export const accountUpdateSchema = z.object({
  email: emailSchema.optional(),
  password: z.string().min(1, 'Password is required').optional(),
  notes: z.string().max(500, 'Notes must not exceed 500 characters').optional(),
  tags: z.array(z.string()).max(10, 'Maximum 10 tags allowed').optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided for update',
});

/**
 * Password change validation schema
 */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
  confirmNewPassword: z.string().min(1, 'Please confirm your new password'),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: 'Passwords do not match',
  path: ['confirmNewPassword'],
}).refine((data) => data.currentPassword !== data.newPassword, {
  message: 'New password must be different from current password',
  path: ['newPassword'],
});

/**
 * 2FA setup validation schema
 */
export const twoFactorSetupSchema = z.object({
  token: twoFactorTokenSchema,
});

/**
 * Search/filter validation schema
 */
export const searchSchema = z.object({
  query: z.string().max(100, 'Search query too long').optional(),
  tags: z.array(z.string()).optional(),
  sortBy: z.enum(['created_at', 'updated_at', 'email']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

/**
 * Pagination validation schema
 */
export const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
});

// Type exports for TypeScript
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type AccountInput = z.infer<typeof accountSchema>;
export type AccountUpdateInput = z.infer<typeof accountUpdateSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type TwoFactorSetupInput = z.infer<typeof twoFactorSetupSchema>;
export type SearchInput = z.infer<typeof searchSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
