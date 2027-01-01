import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';

export const RegistrationSuccessPage: React.FC = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-light/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-brand-border bg-white p-8 text-center shadow-cardHover">
        <BrandLogo to="/" size="md" />
        <div className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <Clock className="h-9 w-9" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-brand-dark">
          Pending Admin Approval
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-muted">
          Thank you for registering with TECH565 SPHERE SKILLS. Your account has
          been submitted for review. You will not be able to log in until an
          administrator accepts your registration and sends your onboarding
          details.
        </p>
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-xs text-amber-900">
          Once an administrator approves your account, you&apos;ll be notified and
          can sign in to access your course curriculum and assignments.
        </div>
        <div className="mt-7 space-y-3">
          <Link
            to="/login"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3 text-sm font-semibold text-white hover:bg-brand-primaryHover"
          >
            Go to Sign In
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/"
            className="block w-full rounded-xl border border-brand-border py-2.5 text-sm font-semibold text-brand-ink hover:border-brand-primary"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
};
