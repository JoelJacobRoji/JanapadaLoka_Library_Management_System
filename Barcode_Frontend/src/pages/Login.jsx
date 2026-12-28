import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';
import { Notice, PrimaryButton } from '../components/desk';
import { Mark } from '../layouts/CirculationLayout';

const inputCls =
  'h-12 w-full rounded-lg border border-rule bg-surface px-4 text-[0.9375rem] text-ink placeholder:text-faint transition-colors hover:border-faint focus:border-indigo focus:outline-none focus:ring-2 focus:ring-indigo/15';

export default function Login({ onSignedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const staff = await authService.signIn(username, password);
      onSignedIn(staff);
    } catch (err) {
      setError(err.message || 'Sign-in failed. Try again.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* The library side: who this desk belongs to */}
      <section className="flex flex-col justify-between bg-ink px-6 py-8 text-white sm:px-10 lg:w-[44%] lg:py-12">
        <div className="flex items-center gap-3">
          <Mark />
          <p className="font-serif text-lg font-medium">Janapada Loka Library</p>
        </div>

        <div className="mt-12 max-w-md lg:mt-0">
          <h1 className="font-serif text-4xl leading-[1.1] font-medium sm:text-5xl">Circulation desk</h1>
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-white/70">
            Lend and take back books by scanning the copy’s barcode and the borrower’s card. Staff only.
          </p>
        </div>

        <p className="mt-10 hidden text-sm text-white/50 lg:block">{today}</p>
      </section>

      {/* The form */}
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <form onSubmit={handleSubmit} className="w-full max-w-sm" noValidate>
          <h2 className="font-serif text-3xl font-medium text-ink">Sign in</h2>
          <p className="mt-1.5 text-[0.9375rem] text-muted">Use your library staff account.</p>

          <div className="mt-8 space-y-5">
            <div>
              <label htmlFor="username" className="mb-2 block text-[0.9375rem] font-medium text-ink">
                Username
              </label>
              <input
                id="username"
                className={inputCls}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-[0.9375rem] font-medium text-ink">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`${inputCls} pr-12`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-1 my-auto flex h-10 w-10 items-center justify-center rounded-md text-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-[1.125rem] w-[1.125rem]" /> : <Eye className="h-[1.125rem] w-[1.125rem]" />}
                </button>
              </div>
            </div>

            {error && <Notice title="Couldn’t sign in">{error}</Notice>}

            <PrimaryButton type="submit" loading={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </PrimaryButton>
          </div>

          <p className="mt-8 border-t border-rule pt-5 text-[0.8125rem] leading-relaxed text-muted">
            Forgotten your password? Ask the head librarian to reset it.
          </p>
        </form>
      </main>
    </div>
  );
}
