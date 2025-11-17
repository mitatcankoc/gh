import type { Metadata } from 'next';
import LoginForm from '@/components/auth/LoginForm';

export const metadata: Metadata = {
  title: 'Giriş Yap | GPT Hesap Yönetim Sistemi',
  description: 'GPT hesap yönetim sistemine giriş yapın',
};

export default function LoginPage() {
  return <LoginForm />;
}

