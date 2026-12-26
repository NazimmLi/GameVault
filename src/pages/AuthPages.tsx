import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login, claimAdmin } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // First-run admin claim state (only shown when no admin account exists yet)
  const [canClaimAdmin, setCanClaimAdmin] = useState(false);
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [adminName, setAdminName] = useState('Store Administrator');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');

  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => setCanClaimAdmin(res.data.can_claim_admin))
      .catch(() => {});
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const user = await login(email, password);
      notify(`Welcome back, ${user.full_name}.`, 'success');
      navigate(redirect.startsWith('/') ? redirect : '/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClaimAdmin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const user = await claimAdmin(adminName, adminEmail, adminPass);
      notify(`Admin account initialized for ${user.email}.`, 'success');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize admin account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="rounded-2xl bg-[#1b1536] border border-white/10 p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-white">Sign In to GameVault</h1>
          <p className="text-sm text-[#9e97ba]">
            Access your saved cart, simulated order history, and digital DEMO keys.
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-[#b2abd0]">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white placeholder:text-[#7c759e] focus:outline-none focus:border-[#7c4dff]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-[#b2abd0]">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white placeholder:text-[#7c759e] focus:outline-none focus:border-[#7c4dff]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-sm text-[#9e97ba] pt-2 border-t border-white/8">
          New to GameVault?{' '}
          <Link
            to={`/register${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
            className="font-medium text-[#cbb8ff] hover:text-white"
          >
            Create an account
          </Link>
        </div>
      </div>

      {/* First-Run Admin Bootstrap (Locks automatically once claimed) */}
      {canClaimAdmin && (
        <div className="rounded-2xl bg-[#1b1536] border border-[#7c4dff]/35 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#b89eff] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-white">First-Run Administrator Setup</h2>
              <p className="text-xs text-[#a69fc6] leading-relaxed">
                No administrator account has been claimed on this instance yet. Set up the initial admin account below to test the Admin Dashboard. This setup locks automatically once claimed.
              </p>
            </div>
          </div>

          {!showClaimForm ? (
            <button
              type="button"
              onClick={() => setShowClaimForm(true)}
              className="w-full h-10 rounded-lg bg-[#261e4d] hover:bg-[#312761] border border-white/10 text-sm font-medium text-white transition-colors"
            >
              Initialize Administrator Account
            </button>
          ) : (
            <form onSubmit={handleClaimAdmin} className="space-y-3 pt-2 border-t border-white/8">
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Administrator Name"
                className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
              />
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@gamevault.local"
                className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
              />
              <input
                type="password"
                required
                minLength={8}
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="Choose password (min 8 chars)"
                className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white"
              >
                {submitting ? 'Creating Admin...' : 'Claim Admin Access'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password confirmation does not match.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const user = await register(fullName, email, password, confirmPassword);
      notify(`Account created! Welcome to GameVault, ${user.full_name}.`, 'success');
      navigate(redirect.startsWith('/') ? redirect : '/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-2xl bg-[#1b1536] border border-white/10 p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-white">Create Your Account</h1>
          <p className="text-sm text-[#9e97ba]">
            Register to save your cart across sessions, complete simulated checkout, and store DEMO keys.
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#b2abd0]">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white placeholder:text-[#7c759e] focus:outline-none focus:border-[#7c4dff]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#b2abd0]">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white placeholder:text-[#7c759e] focus:outline-none focus:border-[#7c4dff]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#b2abd0]">
              Password (minimum 8 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white placeholder:text-[#7c759e] focus:outline-none focus:border-[#7c4dff]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#b2abd0]">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white placeholder:text-[#7c759e] focus:outline-none focus:border-[#7c4dff]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="text-center text-sm text-[#9e97ba] pt-2 border-t border-white/8">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#cbb8ff] hover:text-white">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
