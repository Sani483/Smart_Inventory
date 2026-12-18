import { useState } from 'react';
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/useAuth.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrorMessage('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    const passwordBytes = new TextEncoder().encode(form.password).length;

    if (!name) {
      setErrorMessage('Enter your name.');
      return;
    }
    if (!emailPattern.test(email)) {
      setErrorMessage('Enter a valid email address.');
      return;
    }
    if (passwordBytes < 8 || passwordBytes > 72) {
      setErrorMessage('Password must be at least 8 characters and no more than 72 bytes.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const result = await register({ name, email, password: form.password });
      navigate('/login', {
        replace: true,
        state: { notice: result.message ?? 'Account created. Sign in to continue.' }
      });
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? error.message ?? 'Unable to create your account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      description="Set up your workspace to manage products and orders."
      footer={<>Already have an account? <Link className="font-semibold text-cyan-300 hover:text-cyan-200" to="/login">Sign in</Link></>}
    >
      {errorMessage && (
        <div className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200" role="alert">
          {errorMessage}
        </div>
      )}

      <form className="space-y-5" noValidate onSubmit={submit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Full name</span>
          <span className="relative block">
            <UserRound aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input
              autoComplete="name"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10"
              name="name"
              onChange={updateField}
              placeholder="Your name"
              required
              type="text"
              value={form.name}
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Email address</span>
          <span className="relative block">
            <Mail aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input
              autoComplete="email"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10"
              name="email"
              onChange={updateField}
              placeholder="you@company.com"
              required
              type="email"
              value={form.email}
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Password</span>
          <span className="relative block">
            <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10"
              name="password"
              onChange={updateField}
              placeholder="At least 8 characters"
              required
              type={showPassword ? 'text' : 'password'}
              value={form.password}
            />
            <button
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-300"
              onClick={() => setShowPassword((visible) => !visible)}
              type="button"
            >
              {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
            </button>
          </span>
          <span className="mt-2 block text-xs text-slate-500">Use at least 8 characters.</span>
        </label>

        <button
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting && <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />}
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}

export default RegisterPage;
