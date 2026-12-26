import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandMark } from '../components/BrandMark.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to log in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount() {
    setEmail('demo@sweety.health');
    setPassword('Password123!');
    setError('');
  }

  return (
    <div className="min-h-screen bg-[#F7F8F6] lg:grid lg:grid-cols-12">
      {/* Calm brand panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#0F766E] p-10 text-white">
        <BrandMark size="lg" light />

        <div className="max-w-sm">
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">
            Steady daily tracking for calmer blood glucose care.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-teal-100">
            Log up to 4 readings each day, catch duplicates before they happen, and review clear
            daily, month-to-date, and monthly summaries in one place.
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-white/15 pt-6 text-xs">
            <div>
              <dt className="text-teal-200">Daily slots</dt>
              <dd className="mt-1 text-base font-semibold text-white">4 per day</dd>
            </div>
            <div>
              <dt className="text-teal-200">Privacy</dt>
              <dd className="mt-1 inline-flex items-center gap-1.5 text-base font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-teal-200" aria-hidden="true" />
                Private log
              </dd>
            </div>
          </dl>
        </div>

        <p className="text-xs text-teal-200/90">
          Built with Node.js, Express, PostgreSQL, and React.
        </p>
      </aside>

      {/* Form side */}
      <main className="flex min-h-screen lg:col-span-7 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandMark size="lg" />
          </div>

          <div className="rounded-2xl border border-[#E5E8E4] bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight text-[#14211E]">Welcome back</h2>
            <p className="mt-1.5 text-sm text-[#556560]">
              Sign in to view your glucose log and reports.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-[#14211E]">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-[#D5DBD4] bg-white px-3.5 py-2.5 text-sm text-[#14211E] transition-colors focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-[#14211E]">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full rounded-lg border border-[#D5DBD4] bg-white px-3.5 py-2.5 pr-10 text-sm text-[#14211E] transition-colors focus:border-[#0F766E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-2.5 flex items-center px-1 text-[#556560] hover:text-[#14211E] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D625C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Log in'}
                {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>
            </form>

            <div className="mt-6 rounded-xl border border-[#DCE8E5] bg-[#F2F8F6] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#0F766E]">Demo account</p>
                  <p className="mt-0.5 text-xs text-[#3D524D] tabular-nums">
                    demo@sweety.health · Password123!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fillDemoAccount}
                  className="shrink-0 rounded-lg border border-[#0F766E]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] transition-colors hover:bg-[#EAF5F3] cursor-pointer"
                >
                  Fill credentials
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-[#556560]">
              New to Sweety?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#0F766E] hover:text-[#0D625C] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
