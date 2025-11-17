'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';
import Select from '@/components/ui/Select';
import { z } from 'zod';

const createCodeSchema = z.object({
  code: z
    .string()
    .length(8)
    .regex(/^[A-Z0-9]+$/, 'Kod sadece büyük harf ve rakam içermelidir')
    .optional(),
  platform: z.enum(['ChatGPT', 'Gemini', 'Claude']),
  game: z.string().min(1, 'Hesap adı zorunludur'),
  max_uses: z
    .number()
    .int()
    .positive('Maksimum kullanım sayısı pozitif olmalıdır'),
  expiry_date: z.string().optional(),
});

type CreateCodeInput = z.infer<typeof createCodeSchema>;

export default function CreateReferralCodeForm() {
  const router = useRouter();
  const { error: showError, success: showSuccess } = useToast();

  const [formData, setFormData] = useState({
    code: '',
    platform: 'ChatGPT',
    game: '',
    max_uses: 10,
    expiry_date: '',
  });
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CreateCodeInput, string>>
  >({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    if (name === 'max_uses') {
      setFormData((prev) => ({ ...prev, [name]: parseInt(value) || 0 }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    if (errors[name as keyof CreateCodeInput]) {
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
    setIsSubmitting(true);

    try {
      const dataToValidate: any = {
        platform: formData.platform,
        game: formData.game,
        max_uses: formData.max_uses,
      };

      if (!autoGenerate && formData.code) {
        dataToValidate.code = formData.code.toUpperCase();
      }

      if (formData.expiry_date) {
        dataToValidate.expiry_date = formData.expiry_date;
      }

      const validatedData = createCodeSchema.parse(dataToValidate);

      const response = await fetch('/api/referral-codes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validatedData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.details) {
          const fieldErrors: Partial<Record<keyof CreateCodeInput, string>> =
            {};
          errorData.details.forEach((issue: any) => {
            if (issue.path[0]) {
              fieldErrors[issue.path[0] as keyof CreateCodeInput] =
                issue.message;
            }
          });
          setErrors(fieldErrors);
        } else {
          throw new Error(errorData.error || 'Failed to create referral code');
        }
        return;
      }

      showSuccess('Referans kodu başarıyla oluşturuldu');
      router.push('/referral-codes');
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Partial<Record<keyof CreateCodeInput, string>> = {};
        error.issues.forEach((issue) => {
          if (issue.path[0]) {
            fieldErrors[issue.path[0] as keyof CreateCodeInput] =
              issue.message;
          }
        });
        setErrors(fieldErrors);
      } else if (error instanceof Error) {
        setGeneralError(error.message);
      } else {
        setGeneralError('Beklenmeyen bir hata oluştu');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6">
        Yeni Referans Kodu Oluştur
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Platform */}
        <div>
          <label
            htmlFor="platform"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Platform *
          </label>
          <Select
            value={formData.platform}
            onChange={(value) => handleChange({ target: { name: 'platform', value } } as any)}
            options={[
              { value: 'ChatGPT', label: 'ChatGPT' },
              { value: 'Gemini', label: 'Gemini' },
              { value: 'Claude', label: 'Claude' },
            ]}
            disabled={isSubmitting}
            className={errors.platform ? 'ring-2 ring-red-500' : ''}
          />
          {errors.platform && (
            <p className="mt-1 text-sm text-red-600">{errors.platform}</p>
          )}
        </div>

        {/* Manual Code Input toggle */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="auto-generate"
              checked={autoGenerate}
              onChange={(e) => setAutoGenerate(e.target.checked)}
              className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label
              htmlFor="auto-generate"
              className="text-sm text-blue-900 cursor-pointer"
            >
              <span className="font-medium">Otomatik kod oluştur</span>
              <p className="text-blue-700 mt-1">
                İşaretlenirse sistem otomatik olarak benzersiz bir kod üretir.
              </p>
            </label>
          </div>
        </div>

        {!autoGenerate && (
          <div>
            <label
              htmlFor="code"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Kod *
            </label>
            <input
              type="text"
              id="code"
              name="code"
              value={formData.code}
              onChange={handleChange}
              disabled={isSubmitting}
              maxLength={8}
              className={`w-full px-3 py-2 border rounded-md font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.code ? 'border-red-500' : 'border-gray-300'
              } ${isSubmitting ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              placeholder="ABC12345"
            />
            {errors.code && (
              <p className="mt-1 text-sm text-red-600">{errors.code}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              8 karakter, sadece büyük harf (A-Z) ve rakam (0-9)
            </p>
          </div>
        )}

        {/* Hesap adı */}
        <div>
          <label
            htmlFor="game"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Hesap adı *
          </label>
          <input
            id="game"
            name="game"
            type="text"
            value={formData.game}
            onChange={handleChange}
            disabled={isSubmitting}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.game ? 'border-red-500' : 'border-gray-300'
            } ${isSubmitting ? 'bg-gray-100 cursor-not-allowed' : ''}`}
            placeholder="Örn: GPT Ana Hesap"
          />
          {errors.game && (
            <p className="mt-1 text-sm text-red-600">{errors.game}</p>
          )}
        </div>

        {/* Max Uses */}
        <div>
          <label
            htmlFor="max_uses"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Maksimum Kullanım Sayısı *
          </label>
          <input
            type="number"
            id="max_uses"
            name="max_uses"
            value={formData.max_uses}
            onChange={handleChange}
            disabled={isSubmitting}
            min={1}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.max_uses ? 'border-red-500' : 'border-gray-300'
            } ${isSubmitting ? 'bg-gray-100 cursor-not-allowed' : ''}`}
          />
          {errors.max_uses && (
            <p className="mt-1 text-sm text-red-600">{errors.max_uses}</p>
          )}
        </div>

        {/* Expiry Date */}
        <div>
          <label
            htmlFor="expiry_date"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Son kullanma tarihi (opsiyonel)
          </label>
          <input
            type="date"
            id="expiry_date"
            name="expiry_date"
            value={formData.expiry_date}
            onChange={handleChange}
            disabled={isSubmitting}
            className="w-full px-3 py-2 border rounded-md border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
        </div>

        {generalError && (
          <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {generalError}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/referral-codes')}
            disabled={isSubmitting}
          >
            İptal
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Kaydediliyor...' : 'Kodu Oluştur'}
          </Button>
        </div>
      </form>
    </div>
  );
}

