import React, { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Info, MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { USE_MOCK_API } from '@/services/api';
import { authService } from '@/services/endpoints';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const locState = (location.state as {
    devCode?: string;
    deliveryMode?: string;
  } | null) ?? null;

  const email = searchParams.get('email') || 'student@tech565.edu';
  const [devCode, setDevCode] = useState<string | undefined>(locState?.devCode);
  const [deliveryMode, setDeliveryMode] = useState<string | undefined>(
    locState?.deliveryMode
  );
  const [code, setCode] = useState(
    USE_MOCK_API ? '565890' : locState?.devCode || ''
  );
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const navigate = useNavigate();

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length < 4) {
      toast.error('Please enter your 6-digit verification code.');
      return;
    }
    setVerifying(true);
    try {
      await authService.verifyEmail(email, code.trim());
      toast.success('Email verified successfully!');
      navigate('/registration-success');
    } catch {
      toast.error('Verification failed. Please check your 6-digit code or request a new one.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-light/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-brand-border bg-white p-8 text-center shadow-cardHover">
        <BrandLogo to="/" size="md" />
        <div className="mx-auto mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-tint text-brand-primary">
          <MailCheck className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-brand-dark">
          Verify Your Email
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          We sent a 6-digit verification code to{' '}
          <strong className="text-brand-dark">{email}</strong>. Open your inbox
          (check Spam or Promotions if you don&apos;t see it) and enter the code
          below.
        </p>

        {email.toLowerCase().endsWith('@gmail.com') && (
          <a
            href="https://mail.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-light/50 px-4 py-2 text-xs font-bold text-brand-dark transition hover:border-brand-primary hover:text-brand-primary"
          >
            <MailCheck className="h-4 w-4 text-brand-primary" />
            Open Gmail Inbox
          </a>
        )}

        {!USE_MOCK_API && deliveryMode === 'console' && devCode && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-left text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Local Dev Email Mode (Console Backend)</p>
                <p className="mt-0.5 leading-relaxed">
                  Real SMTP credentials are not configured in{' '}
                  <code>backend/.env</code> yet, so emails print locally instead
                  of sending to your inbox. Use code:{' '}
                  <strong className="font-mono text-sm text-brand-primary">
                    {devCode}
                  </strong>
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={6}
            placeholder="000000"
            className="w-full rounded-xl border border-brand-border py-3 text-center font-mono text-xl font-bold tracking-[0.4em] text-brand-primary focus:border-brand-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={verifying}
            className="w-full rounded-xl bg-brand-primary py-3 text-sm font-semibold text-white hover:bg-brand-primaryHover disabled:opacity-60"
          >
            {verifying ? 'Verifying...' : 'Verify & Complete Registration'}
          </button>
        </form>

        <button
          type="button"
          disabled={resending}
          onClick={async () => {
            setResending(true);
            try {
              const res = await authService.resendVerificationCode(email);
              if (res.email_delivery_mode) {
                setDeliveryMode(res.email_delivery_mode);
              }
              if (res.dev_verification_code) {
                setDevCode(res.dev_verification_code);
                setCode(res.dev_verification_code);
              }
              toast.info(
                res.dev_verification_code
                  ? `New local verification code generated: ${res.dev_verification_code}`
                  : `New verification code sent to ${email}.`
              );
            } catch {
              toast.error('Could not resend verification code.');
            } finally {
              setResending(false);
            }
          }}
          className="mt-4 text-xs font-semibold text-brand-secondary hover:underline disabled:opacity-60"
        >
          {resending ? 'Sending code...' : 'Resend verification code'}
        </button>
      </div>
    </div>
  );
};
