'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';

interface CodeDisplayTabsProps {
  qrCode: string;
  secret: string;
  assignmentId: string | null;
  onConfirmQRUsed: () => Promise<void>;
  onConfirmSecretRevealed: () => Promise<void>;
}

export default function CodeDisplayTabs({
  qrCode,
  secret,
  assignmentId,
  onConfirmQRUsed,
  onConfirmSecretRevealed,
}: CodeDisplayTabsProps) {
  const [activeTab, setActiveTab] = useState<'qr' | 'manual'>('qr');
  const [qrUsedChecked, setQrUsedChecked] = useState(false);
  const [secretRevealedChecked, setSecretRevealedChecked] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const { success: showSuccess, error: showError } = useToast();

  const handleCopySecret = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      showSuccess('Gizli anahtar kopyalandı');
    } catch (error) {
      showError('Kopyalama başarısız oldu');
    }
  };

  const handleQRUsedChange = async (checked: boolean) => {
    setQrUsedChecked(checked);
    if (checked && assignmentId) {
      setIsConfirming(true);
      try {
        await onConfirmQRUsed();
        showSuccess('QR kod kullanımı kaydedildi');
      } catch (error) {
        showError('Kayıt başarısız oldu');
        setQrUsedChecked(false);
      } finally {
        setIsConfirming(false);
      }
    }
  };

  const handleSecretRevealedChange = async (checked: boolean) => {
    setSecretRevealedChecked(checked);
    if (checked && assignmentId) {
      setIsConfirming(true);
      try {
        await onConfirmSecretRevealed();
        showSuccess('Gizli anahtar görüntüleme kaydedildi');
      } catch (error) {
        showError('Kayıt başarısız oldu');
        setSecretRevealedChecked(false);
      } finally {
        setIsConfirming(false);
      }
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('qr')}
          className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
            activeTab === 'qr'
              ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          QR Kod
        </button>
        <button
          onClick={() => setActiveTab('manual')}
          className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
            activeTab === 'manual'
              ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          Manuel Giriş
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {activeTab === 'qr' ? (
          <div className="space-y-6">
            {/* QR Code Display */}
            <div className="flex justify-center">
              <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
                <img
                  src={qrCode}
                  alt="2FA QR Code"
                  className="w-64 h-64"
                />
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-blue-900 mb-2">
                Nasıl Kullanılır?
              </h3>
              <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
                <li>Authenticator uygulamanızı açın (Google Authenticator, Authy, vb.)</li>
                <li>Yeni hesap ekle veya QR kod tara seçeneğini seçin</li>
                <li>Yukarıdaki QR kodu telefonunuzun kamerasıyla tarayın</li>
                <li>Hesap başarıyla eklendiğinde aşağıdaki kutucuğu işaretleyin</li>
              </ol>
            </div>

            {/* Confirmation Checkbox */}
            <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <input
                type="checkbox"
                id="qr-used"
                checked={qrUsedChecked}
                onChange={(e) => handleQRUsedChange(e.target.checked)}
                disabled={isConfirming}
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="qr-used" className="text-sm text-gray-700 cursor-pointer">
                <span className="font-medium">QR kodu kullandım</span>
                <p className="text-gray-600 mt-1">
                  QR kodu taradığınızı ve authenticator uygulamanıza eklediğinizi onaylıyorum.
                </p>
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Manual Entry Instructions */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-yellow-900 mb-2">
                Manuel Giriş
              </h3>
              <p className="text-sm text-yellow-800">
                QR kodu tarayamıyorsanız, aşağıdaki gizli anahtarı manuel olarak authenticator uygulamanıza girebilirsiniz.
              </p>
            </div>

            {/* Show Secret Button */}
            {!showSecret ? (
              <div className="text-center">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => setShowSecret(true)}
                >
                  Gizli Anahtar Kodunu Göster
                </Button>
                <p className="text-sm text-gray-600 mt-3">
                  Bu kodu kimseyle paylaşmayın ve güvenli bir yerde saklayın.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Secret Display */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Gizli Anahtar Kodu
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={secret}
                      readOnly
                      className="flex-1 px-4 py-3 bg-gray-50 border border-gray-300 rounded-md font-mono text-lg text-center tracking-wider"
                    />
                    <Button
                      variant="outline"
                      onClick={handleCopySecret}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </Button>
                  </div>
                </div>

                {/* Manual Entry Instructions */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-blue-900 mb-2">
                    Manuel Giriş Adımları
                  </h3>
                  <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
                    <li>Authenticator uygulamanızı açın</li>
                    <li>Yeni hesap ekle seçeneğini seçin</li>
                    <li>"Manuel giriş" veya "Anahtar gir" seçeneğini seçin</li>
                    <li>Yukarıdaki gizli anahtarı kopyalayıp yapıştırın</li>
                    <li>Hesap başarıyla eklendiğinde aşağıdaki kutucuğu işaretleyin</li>
                  </ol>
                </div>

                {/* Confirmation Checkbox */}
                <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <input
                    type="checkbox"
                    id="secret-revealed"
                    checked={secretRevealedChecked}
                    onChange={(e) => handleSecretRevealedChange(e.target.checked)}
                    disabled={isConfirming}
                    className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="secret-revealed" className="text-sm text-gray-700 cursor-pointer">
                    <span className="font-medium">Gizli anahtar kodunu gördüm</span>
                    <p className="text-gray-600 mt-1">
                      Gizli anahtarı kopyaladığımı ve authenticator uygulamama eklediğimi onaylıyorum.
                    </p>
                  </label>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
