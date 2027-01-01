import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { authService } from '@/services/endpoints';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export const ForgotPasswordPage: React.FC = () => {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: { email: string }) => {
    try {
      await authService.forgotPassword(data.email);
      setSentTo(data.email);
    } catch {
      toast.error('Unable to send reset link right now.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-light/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-brand-border bg-white p-8 shadow-cardHover">
        <div className="text-center">
          <BrandLogo to="/" size="md" />
          <h1 className="mt-5 font-display text-2xl font-extrabold text-brand-dark">
            Forgot Password
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            Enter your account email and we will send a password reset link.
          </p>
        </div>

        {sentTo ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
            <p className="mt-2 text-sm font-bold text-emerald-950">
              Reset Link Dispatched
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              We sent recovery instructions to <strong>{sentTo}</strong>.
            </p>
            <Link
              to="/reset-password"
              className="mt-4 inline-block rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white"
            >
              Simulate Open Reset Link →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                <input
                  {...register('email')}
                  type="email"
                  placeholder="you@tech565.edu"
                  className="w-full rounded-xl border border-brand-border py-2.5 pl-10 pr-4 text-sm focus:border-brand-primary focus:outline-none"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-brand-primary py-3 text-sm font-semibold text-white hover:bg-brand-primaryHover disabled:opacity-60"
            >
              {isSubmitting ? 'Sending...' : 'Send Reset Instructions'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-brand-muted">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-brand-primary hover:underline">
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
};
