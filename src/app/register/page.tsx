'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, User, Mail, Lock, Phone, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/Logo';
import { AuthBuffer } from '@/components/AuthBuffer';
import { AccountType } from '@/types';

type AuthPhase = 'idle' | 'email' | 'google' | 'redirecting';

function getSafeNextUrl(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/home';
  }
  return raw;
}

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const nextUrl = getSafeNextUrl(params.get('next'));
  const { user, loading: authLoading, registerWithEmail, loginWithGoogle } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('BOTH');
  const [terms, setTerms] = useState(true);
  const [phase, setPhase] = useState<AuthPhase>('idle');
  const [showBuffer, setShowBuffer] = useState(false);
  const [error, setError] = useState('');

  const isBusy = phase !== 'idle';

  useEffect(() => {
    if (!authLoading && user && phase === 'idle') {
      setPhase('redirecting');
      router.replace(nextUrl);
    }
  }, [authLoading, user, phase, router, nextUrl]);

  // Show the full-screen buffer animation only if registration/redirect takes longer than 200ms
  useEffect(() => {
    if (!isBusy) {
      setShowBuffer(false);
      return;
    }
    const timer = window.setTimeout(() => setShowBuffer(true), 200);
    return () => window.clearTimeout(timer);
  }, [isBusy]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!terms) {
      setError('Please accept the terms to continue.');
      return;
    }

    setPhase('email');
    try {
      await registerWithEmail({ fullName, email, password, phoneNumber, accountType });
      setPhase('redirecting');
      router.replace(nextUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
      setPhase('idle');
    }
  };

  const handleGoogle = async () => {
    if (isBusy) return;
    setError('');
    setPhase('google');
    try {
      await loginWithGoogle();
      setPhase('redirecting');
      router.replace(nextUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      setPhase('idle');
    }
  };

  const loginHref =
    nextUrl && nextUrl !== '/home'
      ? `/login?next=${encodeURIComponent(nextUrl)}`
      : '/login';

  const bufferMessage =
    phase === 'google'
      ? 'Signing in with Google...'
      : phase === 'redirecting'
        ? 'Opening your dashboard...'
        : 'Creating your account...';

  return (
    <>
      {showBuffer && (
        <AuthBuffer
          message={bufferMessage}
          submessage={
            phase === 'redirecting'
              ? 'Account ready — redirecting now'
              : 'Setting up your WeGoVroom account'
          }
        />
      )}

      <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">
        <div className="card-surface w-full max-w-md p-7 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <Logo size="md" />
            </div>
            <h1 className="text-2xl font-heading font-extrabold text-brand-navy dark:text-white">
              Create your account
            </h1>
            <p className="text-sm text-ink-secondary dark:text-ink-dark-muted">
              One account to book private rides, share seats, and host journeys.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1">
                Full name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-ink-secondary absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  autoComplete="name"
                  disabled={isBusy}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Reddy"
                  className="input-field pl-10 disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-secondary absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  disabled={isBusy}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10 disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1">
                Phone number (optional)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-ink-secondary absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  autoComplete="tel"
                  disabled={isBusy}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="input-field pl-10 disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-secondary absolute left-3 top-3.5" />
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    disabled={isBusy}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="input-field pl-9 disabled:opacity-60"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1">
                  Confirm password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  disabled={isBusy}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat"
                  className="input-field disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1.5">
                How will you use WeGoVroom?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'PASSENGER', label: 'Passenger' },
                    { id: 'HOST', label: 'Ride Host' },
                    { id: 'BOTH', label: 'Both' },
                  ] as { id: AccountType; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => setAccountType(opt.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-all disabled:opacity-60 ${
                      accountType === opt.id
                        ? 'border-brand-orange bg-brand-orange-tint text-brand-orange-deep dark:bg-brand-orange/20 dark:text-brand-orange-light'
                        : 'border-surface-border dark:border-brand-dark-border text-ink-secondary dark:text-ink-dark-muted'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-ink-secondary dark:text-ink-dark-muted cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={terms}
                disabled={isBusy}
                onChange={(e) => setTerms(e.target.checked)}
                className="mt-0.5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
              />
              <span>I agree to the WeGoVroom Terms of Service and Privacy Policy (demo app).</span>
            </label>

            <button type="submit" disabled={isBusy} className="btn-primary w-full h-11">
              {phase === 'email' || phase === 'redirecting' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{phase === 'redirecting' ? 'Redirecting...' : 'Creating account...'}</span>
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleGoogle}
            className="btn-secondary w-full h-11"
          >
            {phase === 'google' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Sign up with Google</span>
              </>
            )}
          </button>

          <p className="text-center text-xs text-ink-secondary dark:text-ink-dark-muted">
            Already have an account?{' '}
            <Link href={loginHref} className="font-semibold text-brand-orange hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <AuthBuffer
          variant="page"
          message="Loading registration..."
          submessage="Just a moment"
        />
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
