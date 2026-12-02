import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiClient } from '../../services/apiClient';
import { Badge, Button, Card, ErrorBanner, Input } from '../../components/ui/CommonUI';

// ---------------- REGISTER PAGE ----------------
export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceAreaDefault, setServiceAreaDefault] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referredByCode, setReferredByCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const paramRef = searchParams.get('ref')?.trim();
    if (paramRef) {
      setReferredByCode(paramRef.toUpperCase());
      try {
        sessionStorage.setItem(APP_CONFIG.referralStorageKey, paramRef.toUpperCase());
      } catch {
        // Ignore storage restrictions
      }
    } else {
      try {
        const savedRef = sessionStorage.getItem(APP_CONFIG.referralStorageKey);
        if (savedRef) setReferredByCode(savedRef);
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await register({
      fullName: fullName.trim(),
      companyName: companyName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      serviceAreaDefault: serviceAreaDefault.trim(),
      referredByCode: referredByCode.trim().toUpperCase() || undefined,
    });
    setSubmitting(false);

    if (res.ok && res.data) {
      try {
        sessionStorage.removeItem(APP_CONFIG.referralStorageKey);
      } catch {
        // Ignore
      }
      showToast(
        'success',
        'Account created',
        'Welcome! Now submit your first 20-lead request.'
      );
      navigate('/campaigns');
    } else {
      setError(res.error ?? 'Registration failed. Please check your details.');
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <Card padding="lg">
        <div className="text-center">
          <Badge tone="info">Client Onboarding</Badge>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Create Your Client Account
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Set up your portal to request 20 genuine prospective customers in your service area.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <ErrorBanner message={error} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              placeholder="Alex Rivera"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <Input
              label="Company Name"
              placeholder="Apex Cooling & HVAC"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Business Email"
              type="email"
              placeholder="alex@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Business Phone"
              type="tel"
              placeholder="+1 555-0192"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <Input
            label="Primary Service Area"
            placeholder="e.g., Austin, TX (within 40 km)"
            value={serviceAreaDefault}
            onChange={(e) => setServiceAreaDefault(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Password"
              type="password"
              placeholder="Min 8 chars, letters + numbers"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <Input
            label="Referral Code (Optional)"
            placeholder="e.g., REF-A1B2C3"
            value={referredByCode}
            onChange={(e) => setReferredByCode(e.target.value.toUpperCase())}
          />

          <Button
            type="submit"
            size="lg"
            isLoading={submitting}
            leftIcon={<UserPlus className="h-4 w-4" />}
            className="w-full"
          >
            Create Account &amp; Continue
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-blue-700 hover:underline">
            Sign in here
          </Link>
        </p>
      </Card>
    </div>
  );
};

// ---------------- LOGIN PAGE ----------------
export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const res = await login(email.trim().toLowerCase(), password);
    setSubmitting(false);

    if (res.ok && res.data) {
      showToast('success', 'Welcome back', `Signed in as ${res.data.user.fullName}`);
      if (res.data.user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } else {
      setError(res.error ?? 'Invalid email or password.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Card padding="lg">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Sign In to Portal</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Customer &amp; Administrator access for {APP_CONFIG.brandName}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <ErrorBanner message={error} />}

          <Input
            label="Email Address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="flex justify-end">
            <Link to="/reset-password" className="text-xs font-semibold text-blue-700 hover:underline">
              Forgot your password?
            </Link>
          </div>

          <Button
            type="submit"
            size="lg"
            isLoading={submitting}
            leftIcon={<Lock className="h-4 w-4" />}
            className="w-full"
          >
            Sign In
          </Button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
          New business client?{' '}
          <Link to="/register" className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline">
            Request 20 Verified Leads
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </Card>
    </div>
  );
};

// ---------------- FORGOT / RESET PASSWORD PAGE ----------------
export const ForgotPasswordResetPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<'REQUEST' | 'CONFIRM'>('REQUEST');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await apiClient.requestPasswordReset({ email: email.trim().toLowerCase() });
    setSubmitting(false);

    if (res.ok) {
      showToast(
        'info',
        'Reset instructions sent',
        res.data?.message ?? 'Check your email for the one-time reset code.'
      );
      setStep('CONFIRM');
    } else {
      setError(res.error ?? 'Could not process reset request.');
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('New password must be at least 8 characters with letters and numbers.');
      return;
    }
    setSubmitting(true);
    const res = await apiClient.confirmPasswordReset({
      email: email.trim().toLowerCase(),
      resetToken: resetToken.trim(),
      newPassword,
    });
    setSubmitting(false);

    if (res.ok) {
      showToast('success', 'Password updated', 'Sign in with your new password.');
      navigate('/login');
    } else {
      setError(res.error ?? 'Invalid or expired reset token.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Card padding="lg">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <KeyRound className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Reset Password</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {step === 'REQUEST'
              ? 'Enter your account email to receive a one-time reset code.'
              : 'Enter the code emailed to you along with your new password.'}
          </p>
        </div>

        {step === 'REQUEST' ? (
          <form onSubmit={handleRequestToken} className="mt-6 space-y-4">
            {error && <ErrorBanner message={error} />}
            <Input
              label="Account Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" size="lg" isLoading={submitting} className="w-full">
              Send Reset Code
            </Button>
            <button
              type="button"
              onClick={() => setStep('CONFIRM')}
              className="w-full text-center text-xs font-semibold text-blue-700 hover:underline"
            >
              Already have a reset code?
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmReset} className="mt-6 space-y-4">
            {error && <ErrorBanner message={error} />}
            <Input
              label="Account Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Reset Code"
              placeholder="Paste code from email"
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              required
            />
            <Input
              label="New Password"
              type="password"
              placeholder="Min 8 chars, letters + numbers"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Button type="submit" size="lg" isLoading={submitting} className="w-full">
              Update Password
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          <Link to="/login" className="font-semibold text-blue-700 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
};
