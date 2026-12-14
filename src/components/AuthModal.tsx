import { Lock, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import type { AuthUser } from '../types/store';

interface AuthModalProps {
  open: boolean;
  adminNeedsSetup: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

type AuthTab = 'login' | 'signup' | 'admin-setup';

export function AuthModal({
  open,
  adminNeedsSetup,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<AuthTab>('login');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupName, setSignupName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  const [claimUsername, setClaimUsername] = useState('admin');
  const [claimPassword, setClaimPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed.');
        return;
      }
      onAuthenticated(data.token, data.user);
      onClose();
    } catch {
      setError('Unable to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: signupName,
          username: signupUsername,
          phone: signupPhone,
          password: signupPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create account.');
        return;
      }
      onAuthenticated(data.token, data.user);
      onClose();
    } catch {
      setError('Unable to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/admin-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: claimUsername,
          password: claimPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not set up admin account.');
        return;
      }
      onAuthenticated(data.token, data.user);
      onClose();
    } catch {
      setError('Unable to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[6px] max-w-md w-full p-6 shadow-2xl border border-[#e2e2e2] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login dialog"
          className="absolute top-3.5 right-3.5 p-1.5 text-gray-500 hover:text-black cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2
          id="auth-modal-title"
          className="text-[18px] font-bold text-gray-900 mb-1"
        >
          {tab === 'login'
            ? 'Sign In'
            : tab === 'signup'
              ? 'Create Customer Account'
              : 'First-Time Admin Setup'}
        </h2>
        <p className="text-[12.5px] text-gray-500 mb-4">
          {tab === 'login'
            ? 'Sign in as a customer or enter your Admin username & password to manage the store.'
            : tab === 'signup'
              ? 'Open a customer account to track your orders and save delivery details.'
              : 'Set your initial Store Admin username and password to unlock the Admin Panel.'}
        </p>

        {/* Tab Switcher */}
        <div className="flex border-b border-gray-200 mb-4 gap-2">
          <button
            type="button"
            onClick={() => {
              setError('');
              setTab('login');
            }}
            className={`pb-2 px-2 text-[12.5px] font-semibold border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 ${
              tab === 'login'
                ? 'border-[#e85d04] text-[#e85d04]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Login</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setTab('signup');
            }}
            className={`pb-2 px-2 text-[12.5px] font-semibold border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 ${
              tab === 'signup'
                ? 'border-[#e85d04] text-[#e85d04]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Sign Up</span>
          </button>
          {adminNeedsSetup && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setTab('admin-setup');
              }}
              className={`pb-2 px-2 text-[12.5px] font-semibold border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 ${
                tab === 'admin-setup'
                  ? 'border-[#e85d04] text-[#e85d04]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Setup</span>
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-3 text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-[4px] px-3 py-2"
          >
            {error}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label
                htmlFor="login-username"
                className="block text-[12px] font-medium text-gray-700 mb-1"
              >
                Username or Email
              </label>
              <input
                id="login-username"
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Customer email or Admin username"
                className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[12px] font-medium text-gray-700 mb-1"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
              />
            </div>

            {adminNeedsSetup && (
              <div className="bg-amber-50 border border-amber-200 rounded-[4px] p-2.5 text-[11.5px] text-amber-900">
                Store Owner?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setTab('admin-setup');
                  }}
                  className="font-bold underline cursor-pointer"
                >
                  Claim your Admin username &amp; password
                </button>{' '}
                first.
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-[4px] bg-[#000000] hover:bg-[#1f2937] disabled:opacity-60 text-white text-[12.5px] font-bold uppercase tracking-wide cursor-pointer"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        {tab === 'signup' && (
          <form onSubmit={handleSignup} className="space-y-3">
            <div>
              <label
                htmlFor="signup-name"
                className="block text-[12px] font-medium text-gray-700 mb-1"
              >
                Full Name
              </label>
              <input
                id="signup-name"
                type="text"
                required
                value={signupName}
                onChange={(e) => setSignupName(e.target.value)}
                placeholder="e.g. Mahmudul Hasan"
                className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
              />
            </div>

            <div>
              <label
                htmlFor="signup-username"
                className="block text-[12px] font-medium text-gray-700 mb-1"
              >
                Email or Username
              </label>
              <input
                id="signup-username"
                type="text"
                required
                value={signupUsername}
                onChange={(e) => setSignupUsername(e.target.value)}
                placeholder="you@example.com or username"
                className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
              />
            </div>

            <div>
              <label
                htmlFor="signup-phone"
                className="block text-[12px] font-medium text-gray-700 mb-1"
              >
                Phone Number (Optional)
              </label>
              <input
                id="signup-phone"
                type="tel"
                value={signupPhone}
                onChange={(e) => setSignupPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-[12px] font-medium text-gray-700 mb-1"
              >
                Password (min. 6 characters)
              </label>
              <input
                id="signup-password"
                type="password"
                required
                minLength={6}
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-[4px] bg-[#e85d04] hover:bg-[#d15203] disabled:opacity-60 text-white text-[12.5px] font-bold uppercase tracking-wide cursor-pointer"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {tab === 'admin-setup' && adminNeedsSetup && (
          <form onSubmit={handleAdminClaim} className="space-y-3">
            <div>
              <label
                htmlFor="claim-username"
                className="block text-[12px] font-medium text-gray-700 mb-1"
              >
                Choose Admin Username
              </label>
              <input
                id="claim-username"
                type="text"
                required
                value={claimUsername}
                onChange={(e) => setClaimUsername(e.target.value)}
                placeholder="admin"
                className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
              />
            </div>

            <div>
              <label
                htmlFor="claim-password"
                className="block text-[12px] font-medium text-gray-700 mb-1"
              >
                Choose Admin Password (min. 6 characters)
              </label>
              <input
                id="claim-password"
                type="password"
                required
                minLength={6}
                value={claimPassword}
                onChange={(e) => setClaimPassword(e.target.value)}
                placeholder="Strong admin password"
                className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-[4px] bg-[#e85d04] hover:bg-[#d15203] disabled:opacity-60 text-white text-[12.5px] font-bold uppercase tracking-wide cursor-pointer"
            >
              {loading ? 'Saving...' : 'Claim Admin Access & Open Panel'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
