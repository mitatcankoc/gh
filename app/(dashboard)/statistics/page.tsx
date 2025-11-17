'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useToast } from '@/contexts/ToastContext';
import Select from '@/components/ui/Select';

interface Statistics {
  codesByStatus: {
    active: number;
    used: number;
    cancelled: number;
  };
  dailyClaims: Array<{ date: string; count: number }>;
  popularGames: Array<{ game: string; totalCodes: number; totalUses: number }>;
  totalCodes: number;
  totalClaims: number;
  totalAccounts?: number;
  activeAccounts?: number;
  totalUsers?: number;
  totalAssignments?: number;
}

export default function StatisticsPage() {
  const router = useRouter();
  const { isAdmin, isLoading: authLoading } = useAuth();
  const { error: showError } = useToast();
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState(30);

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.push('/');
    }
  }, [isAdmin, authLoading, router]);

  const fetchStatistics = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/statistics');
      if (!response.ok) {
        throw new Error('Failed to fetch statistics');
      }
      const data = await response.json();
      setStatistics(data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
      showError('İstatistikler yüklenirken bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    if (isAdmin) {
      fetchStatistics();
    }
  }, [isAdmin, fetchStatistics]);

  if (authLoading || !isAdmin) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" text="İstatistikler yükleniyor..." />
      </div>
    );
  }

  if (!statistics) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-gray-600">İstatistik verisi bulunamadı</div>
      </div>
    );
  }

  const slicedClaims = statistics.dailyClaims.slice(-dateRange);
  const maxCount =
    slicedClaims.length > 0
      ? Math.max(...slicedClaims.map((c) => c.count), 1)
      : 1;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">İstatistikler</h1>
        <p className="mt-1 text-gray-600">
          Sistem kullanım istatistikleri ve raporlar.
        </p>
      </div>

      {/* Summary cards */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Toplam Kod</p>
              <p className="text-3xl font-bold text-gray-900">
                {statistics.totalCodes}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <span className="text-2xl">#</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Toplam Talep</p>
              <p className="text-3xl font-bold text-gray-900">
                {statistics.totalClaims}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
              <span className="text-2xl">✓</span>
            </div>
          </div>
        </div>

        {statistics.totalAccounts !== undefined && (
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Toplam Hesap</p>
                <p className="text-3xl font-bold text-gray-900">
                  {statistics.totalAccounts}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-100">
                <span className="text-2xl">H</span>
              </div>
            </div>
          </div>
        )}

        {statistics.totalUsers !== undefined && (
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Toplam Kullanıcı</p>
                <p className="text-3xl font-bold text-gray-900">
                  {statistics.totalUsers}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
                <span className="text-2xl">👤</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Status + popular games */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Codes by status */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">
            Kod durumları
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-4 w-4 rounded bg-green-500" />
                <span className="text-gray-700">Aktif</span>
              </div>
              <span className="text-2xl font-bold text-gray-900">
                {statistics.codesByStatus.active}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-4 w-4 rounded bg-blue-500" />
                <span className="text-gray-700">Kullanıldı</span>
              </div>
              <span className="text-2xl font-bold text-gray-900">
                {statistics.codesByStatus.used}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-4 w-4 rounded bg-gray-500" />
                <span className="text-gray-700">İptal edildi</span>
              </div>
              <span className="text-2xl font-bold text-gray-900">
                {statistics.codesByStatus.cancelled}
              </span>
            </div>
          </div>
        </div>

        {/* Popular games */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">
            Popüler oyunlar
          </h3>
          <div className="space-y-3">
            {statistics.popularGames.slice(0, 5).map((game, index) => (
              <div
                key={game.game}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-gray-400">
                    #{index + 1}
                  </span>
                  <span className="text-gray-700">{game.game}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-gray-900">
                    {game.totalUses} kullanım
                  </div>
                  <div className="text-xs text-gray-500">
                    {game.totalCodes} kod
                  </div>
                </div>
              </div>
            ))}
            {statistics.popularGames.length === 0 && (
              <p className="py-4 text-center text-gray-500">
                Henüz veri yok.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Daily claims */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Günlük talepler
          </h3>
          <Select
            value={dateRange.toString()}
            onChange={(value) => setDateRange(Number(value))}
            options={[
              { value: '7', label: 'Son 7 gün' },
              { value: '30', label: 'Son 30 gün' },
              { value: '90', label: 'Son 90 gün' },
            ]}
            className="w-auto min-w-[150px]"
          />
        </div>
        {slicedClaims.length === 0 ? (
          <p className="py-8 text-center text-gray-500">
            Henüz talep verisi yok.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <div className="flex h-64 items-end gap-2">
              {slicedClaims.map((claim) => {
                const height = (claim.count / maxCount) * 100;
                return (
                  <div
                    key={claim.date}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <div className="text-xs font-semibold text-gray-600">
                      {claim.count}
                    </div>
                    <div
                      className="w-full rounded-t bg-blue-500 transition-colors hover:bg-blue-600"
                      style={{ height: `${height}%`, minHeight: '4px' }}
                      title={`${claim.date}: ${claim.count} talep`}
                    />
                    <div className="origin-top-left whitespace-nowrap text-xs text-gray-500">
                      {new Date(claim.date).toLocaleDateString('tr-TR', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

