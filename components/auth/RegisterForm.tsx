'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { registerSchema, type RegisterInput } from '@/utils/validation';
import { z } from 'zod';

type PasswordStrength = 'weak' | 'medium' | 'strong';

export default function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();

  const [formData, setFormData] = useState<
    RegisterInput & { fullName?: string }
  >({
    email: '',
    password: '',
    confirmPassword: '',
    referralCode: undefined,
    fullName: '',
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof RegisterInput | 'fullName', string>>
  >({});
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const passwordStrength = useMemo((): {
    strength: PasswordStrength;
    label: string;
    color: string;
  } => {
    const password = formData.password;

    if (!password) {
      return { strength: 'weak', label: '', color: '' };
    }

    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) {
      return { strength: 'weak', label: 'Zayıf', color: 'bg-red-500' };
    }
    if (score <= 4) {
      return { strength: 'medium', label: 'Orta', color: 'bg-yellow-500' };
    }
    return { strength: 'strong', label: 'Güçlü', color: 'bg-green-500' };
  }, [formData.password]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (generalError) {
      setGeneralError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setGeneralError('');
    setIsLoading(true);

    try {
      const validatedData = registerSchema.parse({
        email: formData.email,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        referralCode: formData.referralCode || undefined,
      });

      const { error } = await register(
        validatedData.email,
        validatedData.password,
        formData.fullName || undefined,
      );

      if (error) {
        setGeneralError(error);
      } else {
        router.push('/');
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Partial<
          Record<keyof RegisterInput | 'fullName', string>
        > = {};
        error.issues.forEach((issue) => {
          if (issue.path[0]) {
            fieldErrors[issue.path[0] as keyof typeof fieldErrors] =
              issue.message;
          }
        });
        setErrors(fieldErrors);
      } else {
        setGeneralError(
          'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-6 text-center">
        <h1 className="text-sm font-semibold tracking-[0.2em] text-gray-400">
          GPT MANAGER
        </h1>
        <p className="mt-1 text-2xl font-bold text-gray-900">Yeni hesap oluşturun</p>
        <p className="mt-1 text-sm text-gray-500">
          Yönetim paneline erişmek için birkaç bilgiyi doldurun.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <h2 className="mb-6 text-center text-lg font-semibold text-gray-900">
          Kayıt Ol
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="fullName"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Ad Soyad
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              disabled={isLoading}
              className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                errors.fullName ? 'border-red-500' : 'border-gray-300'
              } ${isLoading ? 'cursor-not-allowed bg-gray-100' : ''}`}
              placeholder="Adınız ve soyadınız"
            />
            {errors.fullName && (
              <p className="mt-1 text-sm text-red-600">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              E-posta *
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              disabled={isLoading}
              className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                errors.email ? 'border-red-500' : 'border-gray-300'
              } ${isLoading ? 'cursor-not-allowed bg-gray-100' : ''}`}
              placeholder="ornek@email.com"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Şifre *
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              disabled={isLoading}
              className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                errors.password ? 'border-red-500' : 'border-gray-300'
              } ${isLoading ? 'cursor-not-allowed bg-gray-100' : ''}`}
              placeholder="En az 8 karakter"
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password}</p>
            )}

            {passwordStrength.label && (
              <div className="mt-2 flex items-center gap-2 text-xs">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full ${passwordStrength.color}`}
                    style={{
                      width:
                        passwordStrength.strength === 'weak'
                          ? '33%'
                          : passwordStrength.strength === 'medium'
                          ? '66%'
                          : '100%',
                    }}
                  />
                </div>
                <span className="text-gray-600">
                  Şifre gücü: {passwordStrength.label}
                </span>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Şifre tekrar *
            </label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              disabled={isLoading}
              className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
              } ${isLoading ? 'cursor-not-allowed bg-gray-100' : ''}`}
              placeholder="Şifrenizi tekrar girin"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-red-600">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="referralCode"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Referans kodu (opsiyonel)
            </label>
            <input
              type="text"
              id="referralCode"
              name="referralCode"
              value={formData.referralCode || ''}
              onChange={handleChange}
              disabled={isLoading}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="VARSA referans kodunuz"
            />
            {errors.referralCode && (
              <p className="mt-1 text-sm text-red-600">
                {errors.referralCode}
              </p>
            )}
          </div>

          {generalError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {generalError}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className={`flex w-full items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-white transition-colors ${
              isLoading
                ? 'cursor-not-allowed bg-indigo-400'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {isLoading ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Zaten hesabınız var mı?{' '}
            <a
              href="/login"
              className="font-medium text-indigo-600 hover:text-indigo-700"
            >
              Giriş yap
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

