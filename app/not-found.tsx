import Link from 'next/link';
import Button from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
        <div className="mx-auto w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-4">
          <span className="text-4xl font-bold text-blue-600">404</span>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Sayfa Bulunamadı
        </h2>

        <p className="text-gray-600 mb-6">
          Aradığınız sayfa mevcut değil veya taşınmış olabilir.
        </p>

        <Link href="/">
          <Button variant="primary" fullWidth>
            Ana Sayfaya Dön
          </Button>
        </Link>
      </div>
    </div>
  );
}
