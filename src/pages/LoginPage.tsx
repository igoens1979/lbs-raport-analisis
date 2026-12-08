import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ErrorState } from '../components/shared/States';

export function LoginPage() {
  const { user, loading, demo, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && !loading) navigate('/', { replace: true });
  }, [user, loading, navigate]);

  if (loading) return <div className="grid min-h-screen place-items-center text-[14px] text-muted">Memuat sesi…</div>;
  if (user) return <Navigate to="/" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') await signIn(email, password);
      else await signUp(email, password);
      navigate('/', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal mengautentikasi pengguna.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-ground px-4 py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex items-center gap-2.5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" strokeWidth="1.5" />
            <path d="M6 8h12M6 12h8M6 16h10" stroke="currentColor" strokeWidth="1.5" />
            <rect x="16" y="14" width="2" height="4" fill="currentColor" />
          </svg>
          <div>
            <p className="text-[16px] font-semibold">LBS Raport Analisis</p>
            <p className="text-[12px] text-muted">Analisa laporan operasional & keuangan</p>
          </div>
        </div>

        <div className="card p-6">
          <h1 className="text-[24px] font-semibold leading-8">
            {mode === 'login' ? 'Masuk ke workspace' : 'Buat akun workspace'}
          </h1>
          <p className="mt-2 text-[14px] text-muted">
            {demo
              ? 'Mode demo aktif — Anda boleh masuk dengan email apa pun.'
              : 'Kelola laporan Excel perusahaan Anda dalam satu tempat.'}
          </p>

          <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
            <label className="block">
              <span className="section-label mb-2 block">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="control w-full"
                placeholder="nama@perusahaan.co.id"
                autoComplete="email"
              />
            </label>
            <label className="block">
              <span className="section-label mb-2 block">Kata sandi</span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="control w-full"
                placeholder="Minimal 6 karakter"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>
            {error && <ErrorState message={error} />}
            <Button type="submit" variant="primary" className="w-full" disabled={busy}>
              {busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}
              <ArrowRight size={15} />
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between gap-3 text-[13px] text-muted">
            <span>{mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}</span>
            <button
              type="button"
              className="text-ink underline-offset-2 hover:underline"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
            >
              {mode === 'login' ? 'Daftar' : 'Masuk'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
