import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { authService } from '@/services/endpoints';

const schema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlToken = searchParams.get('token')?.trim() || '';
  const [resetToken, setResetToken] = useState(urlToken);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string; confirmPassword: string }>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: { password: string; confirmPassword: string }) => {
    try {
      await authService.resetPasswordConfirm(
        values.password,
        resetToken.trim() || 'demo-token'
      );
      toast.success('Password updated successfully. You can now sign in.');
      navigate('/login');
    } catch {
      toast.error('Could not reset password. Please verify your reset token and try again.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-light/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-brand-border bg-white p-8 shadow-cardHover">
        <div className="text-center">
          <BrandLogo to="/" size="md" />
          <h1 className="mt-5 font-display text-2xl font-extrabold text-brand-dark">
            Reset Password
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            Choose a strong new password for your TECH565 account.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          {!urlToken && (
            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Reset Token
              </label>
              <input
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset token from your email"
                className="mt-1.5 w-full rounded-xl border border-brand-border px-3.5 py-2.5 font-mono text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-brand-dark">
              New Password
            </label>
            <input
              {...register('password')}
              type="password"
              className="mt-1.5 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.password.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-dark">
              Confirm New Password
            </label>
            <input
              {...register('confirmPassword')}
              type="password"
              className="mt-1.5 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-brand-primary py-3 text-sm font-semibold text-white hover:bg-brand-primaryHover disabled:opacity-60"
          >
            {isSubmitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-brand-muted">
          <Link to="/login" className="font-semibold text-brand-primary hover:underline">
            Return to Login
          </Link>
        </p>
      </div>
    </div>
  );
};
