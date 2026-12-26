import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandMark } from '../components/BrandMark.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const nextErrors = {};

    if (!name.trim()) nextErrors.name = 'Please enter your name.';
    if (!email.trim()) nextErrors.email = 'Please enter your email address.';
    if (!password) {
      nextErrors.password = 'Please enter a password.';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (err) {
      setFieldErrors(err.errors || {});
      setError(err.message || 'Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8F6] lg:grid lg:grid-cols-12">
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#0F766E] p-10 text-white">
        <BrandMark size="lg" light />

        <div className="max-w-sm">
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">
            Create your private blood glucose journal.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-teal-100">
            Your readings stay strictly private to your account. Passwords are stored securely with
            bcrypt hashing — never plain text.
          </p>
        </div>

        <p className="text-xs text-teal-200/90">
          Simple, fast, and built for everyday diabetes care.
        </p>
      </aside>

      <main className="flex min-h-screen lg:col-span-7 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandMark size="lg" />
          </div>

          <div className="rounded-2xl border border-[#E5E8E4] bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight text-[#14211E]">Create your account</h2>
            <p className="mt-1.5 text-sm text-[#556560]">
              Start logging your daily blood glucose readings in seconds.
            </p>

            {error && !Object.values(fieldErrors).includes(error) && (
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
                <label htmlFor="register-name" className="block text-sm font-medium text-[#14211E]">
                  Full name
                </label>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Aarav Mehta"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#14211E] transition-colors ${
                    fieldErrors.name ? 'border-rose-400' : 'border-[#D5DBD4] focus:border-[#0F766E]'
                  }`}
                />
                {fieldErrors.name && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="register-email" className="block text-sm font-medium text-[#14211E]">
                  Email address
                </label>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#14211E] transition-colors ${
                    fieldErrors.email ? 'border-rose-400' : 'border-[#D5DBD4] focus:border-[#0F766E]'
                  }`}
                />
                {fieldErrors.email && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="register-password"
                  className="block text-sm font-medium text-[#14211E]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 pr-10 text-sm text-[#14211E] transition-colors ${
                      fieldErrors.password
                        ? 'border-rose-400'
                        : 'border-[#D5DBD4] focus:border-[#0F766E]'
                    }`}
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
                {fieldErrors.password && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D625C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Creating account...' : 'Create account'}
                {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#556560]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#0F766E] hover:text-[#0D625C] hover:underline"
              >
                Log in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
