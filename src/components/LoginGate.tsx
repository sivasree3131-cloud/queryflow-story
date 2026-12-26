import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { AuthProvider, AuthUser, OAuthProviderAvailability } from '../types/auth';

interface LoginGateProps {
  onAuthenticated: (user: AuthUser) => void;
}

const DEFAULT_OAUTH_STATUS: OAuthProviderAvailability = {
  google: false,
  linkedin: false,
  github: false,
  apple: false,
};

const DEMO_RESET_CODE = '482910';

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function buildDisplayNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'Analyst';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const LoginGate: React.FC<LoginGateProps> = ({ onAuthenticated }) => {
  const [view, setView] = useState<'signin' | 'forgot-request' | 'forgot-verify' | 'forgot-done'>('signin');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [ssoNotice, setSsoNotice] = useState<string | null>(null);
  const [oauthStatus, setOauthStatus] = useState<OAuthProviderAvailability>(DEFAULT_OAUTH_STATUS);

  // Forgot password flow state
  const [resetEmail, setResetEmail] = useState<string>('');
  const [resetCode, setResetCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    fetch('/api/auth/providers')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: OAuthProviderAvailability | null) => {
        if (mounted && data) {
          setOauthStatus(data);
        }
      })
      .catch(() => {
        // Offline/local fallback keeps all providers in demo fallback mode
      });
    return () => {
      mounted = false;
    };
  }, []);

  const completeSignIn = (user: AuthUser) => {
    setError(null);
    onAuthenticated(user);
  };

  const handleEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSsoNotice(null);

    if (!isValidEmail(email)) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    completeSignIn({
      id: `user-email-${Date.now()}`,
      name: buildDisplayNameFromEmail(email.trim()),
      email: email.trim().toLowerCase(),
      provider: 'email',
      role: 'BI Storyteller',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleOAuthSignIn = (provider: Exclude<AuthProvider, 'email' | 'guest'>) => {
    setError(null);
    const labelMap: Record<typeof provider, string> = {
      google: 'Google',
      linkedin: 'LinkedIn',
      github: 'GitHub',
      apple: 'Apple',
    };
    const isConfigured = oauthStatus[provider];
    const providerLabel = labelMap[provider];

    if (!isConfigured) {
      setSsoNotice(
        `${providerLabel} OAuth env vars are not configured locally — signed in using demo ${providerLabel} session.`
      );
    }

    completeSignIn({
      id: `user-${provider}-${Date.now()}`,
      name: `${providerLabel} Analyst`,
      email: `analyst.${provider}@queryflow-demo.local`,
      provider,
      role: isConfigured ? 'SSO Workspace Member' : 'Demo SSO Analyst',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleGuestSignIn = () => {
    setError(null);
    setSsoNotice(null);
    completeSignIn({
      id: `user-guest-${Date.now()}`,
      name: 'Guest Reviewer',
      email: 'guest@queryflow-demo.local',
      provider: 'guest',
      role: 'Preview Access',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleRequestResetCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(resetEmail)) {
      setError('Enter a valid email address to receive your reset code.');
      return;
    }
    setResetCode('');
    setNewPassword('');
    setConfirmPassword('');
    setView('forgot-verify');
  };

  const handleConfirmReset = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (resetCode.trim().length < 4) {
      setError(`Enter the reset code (demo code: ${DEMO_RESET_CODE}).`);
      return;
    }
    if (newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setEmail(resetEmail.trim().toLowerCase());
    setPassword('');
    setView('forgot-done');
  };

  const configuredCount = Object.values(oauthStatus).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-canvas-app flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-5xl grid grid-cols-1 overflow-hidden rounded-2xl border border-canvas-border bg-white shadow-elevated lg:grid-cols-12">
        {/* Left Brand & Value Proposition Panel */}
        <div className="relative flex flex-col justify-between bg-ink-950 p-8 text-white lg:col-span-5 lg:p-10">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl btn-primary-brand text-white">
                <BarChart2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-bold tracking-tight">QueryFlow Story</p>
                <p className="text-xs text-slate-400">Evidence Scrollytelling BI</p>
              </div>
            </div>

            <h1 className="mt-8 text-2xl font-bold leading-snug tracking-tight text-white lg:text-3xl">
              Turn raw datasets and live dashboards into narrated executive stories.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Upload CSV, JSON, or Excel workbooks, configure interactive KPI dashboards, inspect
              SQL audit lineage, and deliver synchronized 7-chapter multilingual narration.
            </p>

            <div className="mt-8 space-y-3.5 text-xs text-slate-200">
              {[
                '60/40 Evidence Deck & synchronized narration panel',
                'SQL audit lineage with live ledger slice filtering',
                'Single-voice narration with custom audio recording',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 border-t border-slate-800 pt-4 text-[11px] text-slate-400">
            Local workspace persistence enabled. OAuth providers operate in demo fallback mode when
            environment keys are absent.
          </div>
        </div>

        {/* Right Authentication Form Panel */}
        <div className="p-7 sm:p-10 lg:col-span-7 flex flex-col justify-center">
          {view === 'signin' && (
            <div className="mx-auto w-full max-w-md space-y-5">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-ink-950">
                  Sign in to your workspace
                </h2>
                <p className="mt-1 text-xs text-ink-500">
                  Use your email, single sign-on provider, or continue as a guest reviewer.
                </p>
              </div>

              {/* OAuth / SSO Buttons */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleOAuthSignIn('google')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs font-semibold text-ink-800 hover:bg-canvas-subtle transition-colors"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
                    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z" />
                    <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1z" />
                    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.6-4.9 6.8-4.9z" />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuthSignIn('linkedin')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs font-semibold text-ink-800 hover:bg-canvas-subtle transition-colors"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#0A66C2" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
                  </svg>
                  <span>Continue with LinkedIn</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuthSignIn('github')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs font-semibold text-ink-800 hover:bg-canvas-subtle transition-colors"
                >
                  <svg className="h-4 w-4 text-ink-900" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
                  </svg>
                  <span>Continue with GitHub</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuthSignIn('apple')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs font-semibold text-ink-800 hover:bg-canvas-subtle transition-colors"
                >
                  <svg className="h-4 w-4 text-ink-900" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16.37 12.64c-.02-2.06 1.68-3.05 1.76-3.1-.96-1.4-2.45-1.59-2.98-1.61-1.27-.13-2.48.75-3.12.75-.64 0-1.64-.73-2.69-.71-1.38.02-2.66.8-3.37 2.04-1.44 2.5-.37 6.2 1.03 8.23.69.99 1.5 2.1 2.57 2.06 1.03-.04 1.42-.67 2.67-.67 1.24 0 1.6.67 2.69.65 1.11-.02 1.81-1.01 2.49-2 .79-1.15 1.11-2.26 1.13-2.32-.02-.01-2.16-.83-2.18-3.32zM14.32 6.6c.57-.69.95-1.65.85-2.6-.82.03-1.82.55-2.4 1.24-.52.6-.98 1.58-.86 2.51.92.07 1.84-.46 2.41-1.15z" />
                  </svg>
                  <span>Continue with Apple</span>
                </button>
              </div>

              {configuredCount === 0 && (
                <p className="text-[11px] text-ink-400 text-center">
                  OAuth providers use local demo fallback when client credentials are not set.
                </p>
              )}

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-canvas-border" />
                <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-ink-400">
                  Or sign in with email
                </span>
                <div className="flex-grow border-t border-canvas-border" />
              </div>

              <form onSubmit={handleEmailSignIn} className="space-y-3.5">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-ink-700">
                    Work Email
                  </label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-400" />
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full rounded-lg border border-canvas-border bg-white py-2 pl-9 pr-3 text-xs text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="block text-xs font-medium text-ink-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setResetEmail(email);
                        setView('forgot-request');
                      }}
                      className="text-xs font-medium text-brand-600 hover:text-brand-700"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative mt-1">
                    <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-400" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password (6+ chars)"
                      className="w-full rounded-lg border border-canvas-border bg-white py-2 pl-9 pr-9 text-xs text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-2.5 text-ink-400 hover:text-ink-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </p>
                )}

                {ssoNotice && (
                  <p className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800">
                    {ssoNotice}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn-primary-brand w-full rounded-lg py-2.5 text-xs font-semibold text-white"
                >
                  Sign In
                </button>
              </form>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleGuestSignIn}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-canvas-border bg-canvas-subtle/60 px-4 py-2 text-xs font-semibold text-ink-700 hover:bg-canvas-subtle transition-colors"
                >
                  <UserCheck className="h-4 w-4 text-brand-600" />
                  <span>Continue as Guest</span>
                </button>
              </div>
            </div>
          )}

          {view === 'forgot-request' && (
            <form onSubmit={handleRequestResetCode} className="mx-auto w-full max-w-md space-y-4">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setView('signin');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 hover:text-ink-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Sign In</span>
              </button>

              <div>
                <h2 className="text-xl font-bold tracking-tight text-ink-950">Reset your password</h2>
                <p className="mt-1 text-xs text-ink-500">
                  Enter the email address associated with your workspace and we will issue a
                  verification reset code.
                </p>
              </div>

              <div>
                <label htmlFor="reset-email" className="block text-xs font-medium text-ink-700">
                  Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="mt-1 w-full rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="btn-primary-brand w-full rounded-lg py-2.5 text-xs font-semibold text-white"
              >
                Send Reset Code
              </button>
            </form>
          )}

          {view === 'forgot-verify' && (
            <form onSubmit={handleConfirmReset} className="mx-auto w-full max-w-md space-y-4">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setView('forgot-request');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 hover:text-ink-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Use a different email</span>
              </button>

              <div>
                <h2 className="text-xl font-bold tracking-tight text-ink-950">
                  Enter verification code
                </h2>
                <p className="mt-1 text-xs text-ink-500">
                  We sent a password reset code to{' '}
                  <span className="font-semibold text-ink-800">{resetEmail}</span>.
                </p>
                <div className="mt-2 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-2 text-[11px] text-brand-800">
                  Local preview mode: use demo code <span className="font-mono font-semibold">{DEMO_RESET_CODE}</span> to complete your reset.
                </div>
              </div>

              <div>
                <label htmlFor="reset-code" className="block text-xs font-medium text-ink-700">
                  Reset Code
                </label>
                <input
                  id="reset-code"
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="mt-1 w-full rounded-lg border border-canvas-border bg-white px-3 py-2 font-mono text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-password" className="block text-xs font-medium text-ink-700">
                    New Password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="6+ characters"
                    className="mt-1 w-full rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="confirm-password" className="block text-xs font-medium text-ink-700">
                    Confirm Password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="mt-1 w-full rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="btn-primary-brand w-full rounded-lg py-2.5 text-xs font-semibold text-white"
              >
                Reset Password
              </button>
            </form>
          )}

          {view === 'forgot-done' && (
            <div className="mx-auto w-full max-w-md space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-ink-950">
                Password updated successfully
              </h2>
              <p className="text-xs leading-relaxed text-ink-600">
                Your password for <span className="font-semibold text-ink-900">{email}</span> has
                been reset. You can now return to Sign In and enter your workspace.
              </p>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setView('signin');
                }}
                className="btn-primary-brand w-full rounded-lg py-2.5 text-xs font-semibold text-white"
              >
                Return to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
