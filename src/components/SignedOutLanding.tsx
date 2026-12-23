import React, { useState } from 'react';
import { Sprout, MapPin, Mail, Gauge, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { HERO_FARMLAND_URL } from '../config/backgrounds';

interface SignedOutLandingProps {
  onGoogleSignIn: () => void;
  onEmailAuth: (mode: 'signin' | 'signup', email: string, password: string) => void;
  onResetPassword: (email: string) => void;
  isSigningIn: boolean;
  notice: string | null;
  successNotice: string | null;
}

export const SignedOutLanding: React.FC<SignedOutLandingProps> = ({
  onGoogleSignIn,
  onEmailAuth,
  onResetPassword,
  isSigningIn,
  notice,
  successNotice,
}) => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onEmailAuth(authMode, email, password);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0B2E1B] text-white">
      <div
        className="agri-bg-layer absolute inset-0"
        style={{
          backgroundImage: `url(${HERO_FARMLAND_URL})`,
        }}
        role="img"
        aria-label="Sunlit green agricultural farmland with an AgriBot robot moving between crop rows"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(125deg, rgba(11, 46, 27, 0.86) 0%, rgba(18, 61, 38, 0.68) 52%, rgba(11, 46, 27, 0.78) 100%)',
        }}
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="flex items-center justify-between gap-8 px-6 py-5 md:px-12">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#228B45] to-[#55B76A] text-white shadow-md">
              <Sprout className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              AgriBot
            </span>
          </div>
          <nav className="hidden items-center gap-6 text-sm font-medium text-[#DDF3DF]/90 md:flex">
            <span className="whitespace-nowrap shrink-0">Precision Telemetry</span>
            <span className="whitespace-nowrap shrink-0">Field Tracking</span>
            <span className="whitespace-nowrap shrink-0">Gmail Alerts</span>
          </nav>
          <div className="shrink-0">
            <span className="text-xs font-medium text-[#DDF3DF]/80 whitespace-nowrap">
              Operator Workspace
            </span>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-8 md:px-12">
          <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="mb-3 text-sm font-medium tracking-wide text-[#DDF3DF]">
                Agricultural Robotics Command Platform
              </p>
              <h1
                className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
                style={{ textWrap: 'balance' }}
              >
                Smart Farming. Smarter Future.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#E9F5EB] sm:text-lg">
                Intelligent Agricultural Robotics for Precision Farming and Sustainable Agriculture.
                Sign in to access live ESP32 monitoring, Google Maps GPS tracking, and Gmail field
                alerts.
              </p>

              <div className="mt-8 grid max-w-xl grid-cols-1 gap-4 text-sm text-[#DDF3DF] sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-[#55B76A]" />
                  <span>Live ESP32 sensors &amp; controls</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#55B76A]" />
                  <span>Google Maps field tracking</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#55B76A]" />
                  <span>Gmail alerts &amp; reports</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="glass-panel rounded-2xl p-6 text-[#0B2E1B] sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-semibold text-[#0B2E1B]">
                    {authMode === 'signin' ? 'Operator Login' : 'Create Account'}
                  </h2>
                  <div className="flex rounded-lg bg-[#E9F3EA] p-0.5">
                    <button
                      type="button"
                      onClick={() => setAuthMode('signin')}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        authMode === 'signin'
                          ? 'bg-[#123D26] text-white'
                          : 'text-[#3E5C4A] hover:text-[#0B2E1B]'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('signup')}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        authMode === 'signup'
                          ? 'bg-[#123D26] text-white'
                          : 'text-[#3E5C4A] hover:text-[#0B2E1B]'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-[#3E5C4A]">
                  Use your AgriBot account password below, or sign in with Google to connect Gmail
                  alerts directly.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1 block text-xs font-semibold text-[#123D26]"
                    >
                      Email / Gmail ID
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 text-sm text-[#0B2E1B] outline-none transition-colors placeholder:text-[#7D9486] focus:border-[#228B45] focus:ring-2 focus:ring-[#55B76A]/25"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="text-xs font-semibold text-[#123D26]"
                      >
                        AgriBot Password
                      </label>
                      {authMode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => onResetPassword(email)}
                          disabled={isSigningIn}
                          className="text-[11px] font-medium text-[#228B45] hover:text-[#123D26] hover:underline whitespace-nowrap"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                        required
                        minLength={authMode === 'signup' ? 6 : undefined}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          authMode === 'signup' ? 'Create a password (min 6 chars)' : 'Enter password'
                        }
                        className="w-full rounded-xl border border-[#228B45]/25 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0B2E1B] outline-none transition-colors placeholder:text-[#7D9486] focus:border-[#228B45] focus:ring-2 focus:ring-[#55B76A]/25"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#4E6D5A] hover:bg-[#F4F7F4] hover:text-[#0B2E1B]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSigningIn}
                    className="btn-agri-primary w-full rounded-xl px-5 py-2.5 text-sm font-semibold"
                  >
                    {isSigningIn
                      ? 'Please wait...'
                      : authMode === 'signin'
                      ? 'Sign In'
                      : 'Create AgriBot Account'}
                  </button>
                </form>

                <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-[#55705F]">
                  <span className="h-px flex-1 bg-[#228B45]/18" />
                  <span>or continue with Google for Gmail access</span>
                  <span className="h-px flex-1 bg-[#228B45]/18" />
                </div>

                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button w-full"
                >
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="h-5 w-5 shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>

                {notice && (
                  <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                    {notice}
                  </p>
                )}

                {successNotice && (
                  <p className="mt-4 rounded-xl bg-[#DDF3DF] px-3.5 py-2.5 text-xs font-medium text-[#123D26]">
                    {successNotice}
                  </p>
                )}

                <div className="mt-5 flex items-start gap-2.5 border-t border-[#228B45]/15 pt-4 text-[11px] leading-relaxed text-[#3E5C4A]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#228B45]" />
                  <span>
                    Do not enter your real Google account password here—use a dedicated AgriBot
                    password above, or choose Sign in with Google to link Gmail securely.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>

        <footer className="px-6 py-5 text-xs text-[#DDF3DF]/75 md:px-12">
          <span>AgriBot Precision Agriculture Platform</span>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span>Live hardware telemetry &amp; field operations</span>
        </footer>
      </div>
    </div>
  );
};
