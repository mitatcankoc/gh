"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";

interface SettingsResponse {
  resendApiKey: string | null;
  alertEmailTo: string | null;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

export default function AdminSettingsPage() {
  const { isAdmin } = useAuth();
  const { error: showError, success: showSuccess } = useToast();

  const [resendApiKey, setResendApiKey] = useState("");
  const [alertEmailTo, setAlertEmailTo] = useState("");
  const [supabaseUrl, setSupabaseUrl] = useState<string | null>(null);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/admin/settings");
        if (!res.ok) {
          throw new Error("Failed to load settings");
        }
        const data: SettingsResponse = await res.json();
        setResendApiKey(data.resendApiKey || "");
        setAlertEmailTo(data.alertEmailTo || "");
        setSupabaseUrl(data.supabaseUrl || null);
        setSupabaseAnonKey(data.supabaseAnonKey || null);
      } catch (error) {
        console.error("Error loading settings:", error);
        showError("Ayarlar yüklenirken bir hata oluştu");
      } finally {
        setIsLoading(false);
      }
    };

    if (isAdmin) {
      fetchSettings();
    } else {
      setIsLoading(false);
    }
  }, [isAdmin, showError]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resendApiKey: resendApiKey || null,
          alertEmailTo: alertEmailTo || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showError(data.error || "Ayarlar kaydedilemedi");
        return;
      }

      showSuccess("Ayarlar kaydedildi");
    } catch (error) {
      console.error("Error saving settings:", error);
      showError("Ayarlar kaydedilirken bir hata oluştu");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="text-lg font-semibold text-gray-900">Ayarlar</h1>
        <p className="mt-2 text-sm text-gray-600">
          Bu sayfaya sadece admin kullanıcılar erişebilir.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-gray-900">
          Sistem Ayarları
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Mail uyarıları ve bağlantı ayarlarını buradan yönetebilirsiniz.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-6"
      >
        {isLoading ? (
          <p className="text-sm text-gray-600">Ayarlar yükleniyor...</p>
        ) : (
          <>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                Supabase Bağlantısı
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Bu değerler ortam değişkenlerinden okunur (.env / Vercel).
                Buradaki alanlar sadece görüntü amaçlıdır.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    NEXT_PUBLIC_SUPABASE_URL
                  </label>
                  <input
                    type="text"
                    value={supabaseUrl || ""}
                    disabled
                    className="w-full cursor-not-allowed rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-xs font-mono text-gray-700"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    NEXT_PUBLIC_SUPABASE_ANON_KEY
                  </label>
                  <textarea
                    value={supabaseAnonKey || ""}
                    disabled
                    rows={3}
                    className="w-full cursor-not-allowed rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-xs font-mono text-gray-700"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <h2 className="text-sm font-semibold text-gray-900">
                Mail Uyarı Ayarları
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Resend API anahtarı ve uyarı maili alacak adres.
                <br />
                Bu alanlar veritabanındaki <code>system_settings</code>{" "}
                tablosunda saklanır ve Edge Function bu değerleri kullanır.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="resendApiKey"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    RESEND_API_KEY
                  </label>
                  <input
                    id="resendApiKey"
                    type="text"
                    value={resendApiKey}
                    onChange={(e) => setResendApiKey(e.target.value)}
                    disabled={isSaving}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="re_xxx..."
                  />
                </div>

                <div>
                  <label
                    htmlFor="alertEmailTo"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    ALERT_EMAIL_TO
                  </label>
                  <input
                    id="alertEmailTo"
                    type="email"
                    value={alertEmailTo}
                    onChange={(e) => setAlertEmailTo(e.target.value)}
                    disabled={isSaving}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="uyari@email.com"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className={`rounded-md px-4 py-2 text-sm font-medium text-white ${
                  isSaving
                    ? 'cursor-not-allowed bg-indigo-400'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {isSaving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

