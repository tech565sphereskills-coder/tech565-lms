import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/context/AuthContext';

const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your administrator email or username')
    .refine(
      (val) =>
        val.toLowerCase() === 'admin' ||
        z.string().email().safeParse(val).success,
      'Enter a valid administrator email address'
    ),
  password: z.string().min(1, 'Enter your password'),
});

type AdminLoginValues = z.infer<typeof adminLoginSchema>;

export const AdminLoginPage: React.FC = () => {
  const { user, isAuthenticated, loginWithCredentials, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const returnTo = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (isAuthenticated && user?.role === 'admin') {
    const dest =
      returnTo && returnTo.startsWith('/admin') && returnTo !== '/admin/login'
        ? returnTo
        : '/admin';
    return <Navigate to={dest} replace />;
  }

  const onSubmit = async (values: AdminLoginValues) => {
    try {
      const loggedUser = await loginWithCredentials(
        values.email,
        values.password
      );
      if (loggedUser.role !== 'admin') {
        logout();
        toast.error(
          'Access denied. This portal is restricted to administrators.'
        );
        return;
      }
      toast.success(`Welcome back, ${loggedUser.first_name}!`);
      const dest =
        returnTo && returnTo.startsWith('/admin') && returnTo !== '/admin/login'
          ? returnTo
          : '/admin';
      navigate(dest, { replace: true });
    } catch (err: unknown) {
      const apiErr = (
        err as { response?: { data?: { message?: string; detail?: string } } }
      )?.response?.data;
      toast.error(
        apiErr?.detail ||
          apiErr?.message ||
          'Invalid administrator credentials.'
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-brand-dark to-slate-900 px-4 py-12 text-white">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="rounded-2xl bg-white/95 px-4 py-2 shadow-soft">
            <BrandLogo />
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-brand-accent/30 bg-brand-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-accent">
            <ShieldCheck className="h-3.5 w-3.5" />
            Authorized Personnel Only
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Administrator Console
          </h1>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Sign in with your administrator credentials to manage students,
            courses, payments, and platform settings.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white p-6 text-brand-dark shadow-2xl sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Administrator Email or Username
              </label>
              <div className="relative mt-1.5">
                <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                <input
                  {...register('email')}
                  type="text"
                  autoComplete="username"
                  placeholder="admin or admin@tech565.edu"
                  className="w-full rounded-xl border border-brand-border bg-brand-light/40 py-2.5 pl-10 pr-4 text-sm transition focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-brand-dark">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-brand-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-brand-border bg-brand-light/40 py-2.5 pl-10 pr-10 text-sm transition focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-dark"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-dark px-5 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-brand-primary disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {isSubmitting ? 'Verifying access...' : 'Sign In to Admin Console'}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
            All administrator sign-ins are recorded in the platform audit log.
            Student or instructor accounts should use the{' '}
            <Link to="/login" className="font-semibold text-brand-primary hover:underline">
              standard login portal
            </Link>
            .
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to TECH565 Website
          </Link>
        </div>
      </div>
    </div>
  );
};
