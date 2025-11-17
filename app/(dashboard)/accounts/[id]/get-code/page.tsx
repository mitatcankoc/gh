'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Button from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';

interface PublicCredentials {
  email: string;
  password: string;
  notes: string | null;
  website: string | null;
  status: string;
}

export default function GetCodePage() {
  const params = useParams();
  const router = useRouter();
  const { error: showError, success: showSuccess } = useToast();
  const { session } = useAuth();

  const accountId = params?.id as string | undefined;

  const [isCheckingLimit, setIsCheckingLimit] = useState(true);
  const [isClaiming, setIsClaiming] = useState(false);

  const [codeData, setCodeData] = useState<{
    code: string;
    assignmentId: string | null;
  } | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [hasClaimedToday, setHasClaimedToday] = useState(false);

  const [credentials, setCredentials] = useState<PublicCredentials | null>(null);
  const [isCredentialsLoading, setIsCredentialsLoading] = useState(true);

  // Hesap bilgilerini getir
  useEffect(() => {
    if (!accountId) {
      setIsCredentialsLoading(false);
      return;
    }

    const fetchCredentials = async () => {
      setIsCredentialsLoading(true);
      try {
        const headers: HeadersInit = {};
        if (session?.access_token) {
          headers.Authorization = `Bearer ${session.access_token}`;
        }

        const response = await fetch(`/api/accounts/${accountId}/credentials`, {
          headers,
        });

        let data: any = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }

        if (!response.ok) {
          console.warn('API error while fetching credentials', {
            status: response.status,
            body: data,
          });
          showError((data && data.error) || 'Hesap bilgileri alınamadı');
          return;
        }

        setCredentials({
          email: data.email || '',
          password: data.password || '',
          notes: data.notes ?? null,
          website: data.website ?? null,
          status: data.status || 'inactive',
        });
      } catch (error: any) {
        console.error('Error fetching account credentials:', error);
        showError(error?.message || 'Hesap bilgileri alınamadı');
      } finally {
        setIsCredentialsLoading(false);
      }
    };

    fetchCredentials();
  }, [accountId, session, showError]);

  // Günlük limit endpoint'ine hafif bir kontrol (artık sadece bilgi amaçlı)
  useEffect(() => {
    const checkDailyLimit = async () => {
      if (!accountId) {
        setIsCheckingLimit(false);
        return;
      }

      setIsCheckingLimit(true);
      try {
        const response = await fetch(
          `/api/daily-limits/check?account_id=${accountId}`,
        );

        if (!response.ok) {
          throw new Error('Günlük limit kontrolü başarısız');
        }

        // Artık burada gelen bilgiyi sadece logluyoruz; herhangi bir kısıtlama yok.
        await response.json().catch(() => null);
      } catch (error) {
        console.error('Error checking daily limit (ignored):', error);
      } finally {
        setIsCheckingLimit(false);
      }
    };

    checkDailyLimit();
  }, [accountId]);

  // Yerel (browser) günlük limit kontrolü: hesap başına günde 1 kez
  useEffect(() => {
    if (!accountId) return;
    if (typeof window === 'undefined') return;

    try {
      const raw = window.localStorage.getItem(`daily_totp_${accountId}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { date?: string };
      const today = new Date().toISOString().split('T')[0];
      if (parsed.date === today) {
        setHasClaimedToday(true);
      }
    } catch {
      // ignore parse errors
    }
  }, [accountId]);

  // Kod alındığında 30 saniyelik geri sayım
  useEffect(() => {
    if (!codeData) {
      setRemainingSeconds(null);
      return;
    }

    setRemainingSeconds(30);

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null) return prev;
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [codeData?.code]);

  const handleClaimCode = async () => {
    if (!accountId) return;

    if (hasClaimedToday) {
      showError(
        'Bu hesap için bugünkü kodu zaten aldınız. Yeni bir kod almak için yarını bekleyin.',
      );
      return;
    }

    setIsClaiming(true);
    try {
      const response = await fetch('/api/daily-limits/claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ account_id: accountId }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error || 'Kod alınırken bir hata oluştu',
        );
      }

      const data = await response.json();
      setCodeData({
        code: data.code,
        assignmentId: data.assignmentId,
      });
      showSuccess('Kod başarıyla alındı');

      // Günlük hakkı işaretle
      try {
        const today = new Date().toISOString().split('T')[0];
        window.localStorage.setItem(
          `daily_totp_${accountId}`,
          JSON.stringify({ date: today }),
        );
        setHasClaimedToday(true);
      } catch {
        // localStorage hatası kritik değil
      }
    } catch (error: any) {
      console.error('Error claiming code:', error);
      showError(error.message || 'Kod alınırken bir hata oluştu');
    } finally {
      setIsClaiming(false);
    }
  };

  if (!accountId) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-gray-700">
          Geçersiz hesap adresi. Lütfen sayfayı doğru bağlantı ile açın.
        </p>
      </div>
    );
  }

  if (isCheckingLimit) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" text="Yükleniyor..." />
      </div>
    );
  }

  const isCodeExpired = remainingSeconds !== null && remainingSeconds <= 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      {/* Geri dön */}
      <button
        onClick={() => router.push('/verify')}
        className="mb-2 flex items-center gap-2 text-sm text-gray-600 transition-colors hover:text-gray-900"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        Geri dön
      </button>

      {/* Hesap bilgileri kartı */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-xl font-semibold text-gray-900">
          Hesap bilgileri
        </h2>
        {isCredentialsLoading ? (
          <p className="text-sm text-gray-500">Hesap bilgileri yükleniyor...</p>
        ) : credentials ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-500">
                  E-posta
                </label>
                <p className="break-all rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-mono text-gray-900">
                  {credentials.email}
                </p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-500">
                  Şifre
                </label>
                <p className="break-all rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-mono text-gray-900">
                  {credentials.password}
                </p>
              </div>
            </div>
            {credentials.notes && (
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-500">
                  Notlar
                </label>
                <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
                  <p className="whitespace-pre-wrap text-sm text-gray-700">
                    {credentials.notes}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            Hesap bilgileri bulunamadı.
          </p>
        )}
      </section>

      {/* Kod kartı */}
      {codeData ? (
        <section className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="space-y-6 text-center">
            <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
              <svg
                className="h-8 w-8 text-blue-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v4a1 1 0 00.293.707l2 2a1 1 0 101.414-1.414L11 10.586V7z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900">
              Giriş kodun
            </h2>
            <p className="text-gray-600">
              Bu kodu hemen kullan. Güvenlik nedeniyle kod kısa süreli
              gösterilir ve ardından ekrandan gizlenir.
            </p>

            {!isCodeExpired ? (
              <>
                <div className="flex justify-center">
                  <div className="rounded-lg bg-gray-900 px-6 py-4 font-mono text-3xl tracking-[0.4em] text-white">
                    {codeData.code}
                  </div>
                </div>
                {typeof remainingSeconds === 'number' && (
                  <p className="text-xs text-gray-500">
                    Kod {remainingSeconds} saniye içinde gizlenecek.
                  </p>
                )}
                <div className="flex flex-col justify-center gap-3 sm:flex-row">
                  <Button
                    variant="primary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(codeData.code);
                        showSuccess('Kod panoya kopyalandı');
                      } catch {
                        showError(
                          'Kod kopyalanamadı, lütfen elle seçip kopyalayın',
                        );
                      }
                    }}
                  >
                    Kodu kopyala
                  </Button>
                </div>
                <p className="text-xs text-gray-500">
                  Kodu kimseyle paylaşmayın ve yalnızca bu oturum için
                  kullanın.
                </p>
              </>
            ) : (
              <p className="text-sm font-medium text-red-600">
                Kod güvenlik için gizlendi. Yeni bir kod almak için bu sayfayı
                yenileyip tekrar "Kodu al" butonuna basabilirsiniz.
              </p>
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
              <svg
                className="h-8 w-8 text-blue-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <h2 className="mb-2 text-xl font-semibold text-gray-900">
              Kod işlemi
            </h2>
            <p className="mb-6 text-gray-600">
              Bu hesap için geçerli giriş kodunu görmek üzeresiniz. İstediğiniz
              zaman yeni bir kod alabilirsiniz.
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={handleClaimCode}
              isLoading={isClaiming}
            >
              Kodu al
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
