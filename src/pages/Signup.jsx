import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { authAPI } from '../services/api';
import { trackSignupView, trackSignupStep } from '../services/signupTracker';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import BoltP from '../components/ui/BoltP';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Signup() {
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [accountExists, setAccountExists] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sending, setSending] = useState(false);
  const otpRefs = useRef([]);

  const { signupVerifyOtp, isLoading } = useAuthStore();
  const navigate = useNavigate();

  // Fire a visit ping + page_view step when the signup page loads.
  useEffect(() => { trackSignupView(); }, []);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setEmailError('');
    if (!email.trim() || !EMAIL_RE.test(email)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setSending(true);
    trackSignupStep('email_submit', { email: email.toLowerCase().trim() });
    try {
      await authAPI.signupRequestOtp({ email: email.toLowerCase().trim() });
      trackSignupStep('otp_requested', { email: email.toLowerCase().trim() });
      setStep('otp');
      toast.success('OTP sent to your email');
    } catch (err) {
      const data = err.response?.data;
      if (data?.code === 'ACCOUNT_EXISTS') {
        // Existing account — nudge to login instead of signup.
        setAccountExists(true);
        setEmailError('An account with this email already exists.');
        toast.error('Account already exists — please log in.');
      } else {
        setAccountExists(false);
        setEmailError(data?.error || 'Failed to send OTP. Please try again.');
      }
    }
    setSending(false);
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    setOtpError('');
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
    e.preventDefault();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      setOtpError('Enter the 6-digit OTP from your email');
      return;
    }
    if (password.length < 8) {
      setOtpError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setOtpError('Passwords do not match');
      return;
    }
    const result = await signupVerifyOtp(email.toLowerCase().trim(), code, password);
    if (result.success) {
      trackSignupStep('otp_verified', { email: email.toLowerCase().trim() });
      trackSignupStep('completed', { email: email.toLowerCase().trim() });
      toast.success('Welcome to Productivo!');
      navigate('/setup-org');
    } else {
      trackSignupStep('error', { detail: result.error || 'verify failed' });
      setOtpError(result.error || 'Invalid OTP');
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <BoltP className="w-14 h-14 mx-auto mb-5 drop-shadow-[0_0_16px_rgba(129,140,248,0.45)]" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50 tracking-tight">
            {step === 'email' ? 'Create free account' : 'Verify your email'}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5">
            {step === 'email'
              ? 'No credit card required'
              : `We sent a 6-digit code to ${email}`}
          </p>
        </div>

        {/* Step 1: Email */}
        {step === 'email' && (
          <form onSubmit={handleRequestOtp} className="space-y-4" noValidate>
            <Input
              label="Email"
              type="email"
              icon="lucide:mail"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setEmailError(''); setAccountExists(false); }}
              error={emailError}
              autoFocus
              required
            />

            {accountExists ? (
              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
                <p className="text-sm text-blue-700 dark:text-blue-300 mb-2">
                  This email is already registered. Log in to continue.
                </p>
                <Button type="button" fullWidth size="lg" onClick={() => navigate('/login')}>
                  Go to Login
                </Button>
              </div>
            ) : (
              <Button type="submit" fullWidth size="lg" loading={sending}>
                Continue with Email
              </Button>
            )}
          </form>
        )}

        {/* Step 2: OTP */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-6" noValidate>
            <div>
              <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    className={`w-11 h-13 text-center text-xl font-bold rounded-xl border-2 outline-none transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50
                      ${otpError
                        ? 'border-red-400 dark:border-red-500'
                        : digit
                          ? 'border-blue-500 dark:border-blue-400'
                          : 'border-gray-200 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400'
                      }`}
                    style={{ height: '52px' }}
                    autoFocus={i === 0}
                  />
                ))}
              </div>
              {otpError && (
                <p className="text-sm text-red-600 dark:text-red-400 text-center mt-2">{otpError}</p>
              )}
            </div>

            {/* Set a password so the user can log in normally later */}
            <div className="space-y-3">
              <Input
                label="Create Password"
                type="password"
                icon="lucide:lock"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setOtpError(''); }}
                required
              />
              <Input
                label="Confirm Password"
                type="password"
                icon="lucide:lock"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setOtpError(''); }}
                required
              />
            </div>

            <Button type="submit" fullWidth size="lg" loading={isLoading}>
              Verify & Create Account
            </Button>

            <div className="text-center space-y-1">
              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={sending}
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
              >
                {sending ? 'Sending...' : 'Resend OTP'}
              </button>
              <p className="text-xs text-gray-400">
                or{' '}
                <button
                  type="button"
                  onClick={() => { setStep('email'); setOtp(['', '', '', '', '', '']); setOtpError(''); }}
                  className="text-gray-500 dark:text-gray-400 hover:underline"
                >
                  change email
                </button>
              </p>
            </div>
          </form>
        )}

        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-8">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
