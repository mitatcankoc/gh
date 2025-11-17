'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { loginSchema, type LoginInput } from '@/utils/validation';
import { z } from 'zod';

export default function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();

  const [formData, setFormData] = useState<LoginInput>({
    email: '',
    password: '',
    twoFactorToken: undefined,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof LoginInput, string>>>({});
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [show2FA, setShow2FA] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name as keyof LoginInput]) {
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
      const validatedData = loginSchema.parse(formData);
      const { error } = await login(validatedData.email, validatedData.password);

      if (error) {
        if (error.includes('2FA') || error.includes('two-factor')) {
          setShow2FA(true);
          setGeneralError('Lütfen 2FA kodunuzu girin.');
        } else {
          setGeneralError(error);
        }
      } else {
        router.push('/');
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Partial<Record<keyof LoginInput, string>> = {};
        error.issues.forEach((issue) => {
          if (issue.path[0]) {
            fieldErrors[issue.path[0] as keyof LoginInput] = issue.message;
          }
        });
        setErrors(fieldErrors);
      } else {
        setGeneralError('Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.');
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
        <p className="mt-1 text-2xl font-bold text-gray-900">Panele giriş yapın</p>
        <p className="mt-1 text-sm text-gray-500">
          GPT hesaplarınızı tek yerden yönetin.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <h2 className="mb-6 text-center text-lg font-semibold text-gray-900">
          Giriş Yap
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              E-posta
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
              Şifre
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
              placeholder="Şifreniz"
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password}</p>
            )}
          </div>

          {show2FA && (
            <div>
              <label
                htmlFor="twoFactorToken"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                2FA Kodu
              </label>
              <input
                type="text"
                id="twoFactorToken"
                name="twoFactorToken"
                value={formData.twoFactorToken || ''}
                onChange={handleChange}
                disabled={isLoading}
                maxLength={6}
                className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.twoFactorToken ? 'border-red-500' : 'border-gray-300'
                } ${isLoading ? 'cursor-not-allowed bg-gray-100' : ''}`}
                placeholder="123456"
              />
              {errors.twoFactorToken && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.twoFactorToken}
                </p>
              )}
            </div>
          )}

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
            {isLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}

