import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Shield,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { DEMO_MODE } from '@/services/api';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address or username')
    .refine(
      (val) => val.toLowerCase() === 'admin' || z.string().email().safeParse(val).success,
      'Enter a valid email address'
    ),
  password: z.string().min(1, 'Enter your password'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { loginAsRole, loginWithCredentials } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const returnTo = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: DEMO_MODE ? 'chiamaka.okafor@tech565.edu' : '',
      password: DEMO_MODE ? 'password123' : '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const loggedUser = await loginWithCredentials(
        values.email,
        values.password
      );
      toast.success(`Welcome back, ${loggedUser.first_name}!`);
      if (returnTo && returnTo.startsWith(`/${loggedUser.role}`)) {
        navigate(returnTo, { replace: true });
      } else {
        navigate(`/${loggedUser.role}`, { replace: true });
      }
    } catch (err: unknown) {
      const apiErr = (
        err as { response?: { data?: { message?: string; detail?: string } } }
      )?.response?.data;
      toast.error(
        apiErr?.detail || apiErr?.message || 'Invalid credentials. Please try again.'
      );
    }
  };

  const quickDemoLogin = (role: 'student' | 'instructor' | 'admin') => {
    loginAsRole(role);
    toast.success(`Signed in to ${role} workspace`);
    navigate(`/${role}`, { replace: true });
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-gradient-to-br from-brand-light via-white to-brand-tint/70 px-4 py-8 sm:px-6 lg:py-12">
      <div className="w-full max-w-5xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 px-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary transition hover:text-brand-primaryHover hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to TECH565 Home
          </Link>
          <p className="text-xs text-brand-muted">
            New to TECH565?{' '}
            <Link
              to="/register"
              className="font-semibold text-brand-primary hover:underline"
            >
              Create Account
            </Link>
          </p>
        </div>

        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-brand-border/90 bg-white shadow-cardHover lg:grid-cols-12">
          {/* Left Brand Panel */}
          <aside className="flex flex-col justify-between bg-gradient-to-br from-brand-dark via-[#0D2A52] to-brand-primary p-6 text-white sm:p-8 lg:col-span-5 lg:p-9">
            <div>
              <div className="flex items-center justify-between gap-2">
                <BrandLogo to="/" size="sm" onDark />
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-accent">
                  LMS Portal
                </span>
              </div>
              <h1 className="mt-6 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                Welcome Back to TECH565
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-sky-100/90">
                Sign in to continue your structured lessons, timed coding
                assessments, final examinations, and verifiable certificates.
              </p>
            </div>

            <div className="mt-8 space-y-3 border-t border-white/15 pt-5 text-xs text-sky-100">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-accent" />
                <span>Resume courses right where you stopped</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-accent" />
                <span>Server-timed Monaco programming assessments</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-accent" />
                <span>Track verification payments &amp; PDF certificates</span>
              </div>
            </div>
          </aside>

          {/* Right Form Panel */}
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="mx-auto w-full max-w-md">
              <h2 className="font-display text-2xl font-extrabold text-brand-dark">
                Portal Sign In
              </h2>
              <p className="mt-1 text-xs text-brand-muted sm:text-sm">
                Enter your registered email and password to access your dashboard.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-brand-dark">
                    Email or Username
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                    <input
                      {...register('email')}
                      type="text"
                      autoComplete="username"
                      placeholder="you@tech565.edu or admin"
                      className="w-full rounded-xl border border-brand-border bg-brand-light/30 py-2.5 pl-10 pr-4 text-sm transition focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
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
                      className="text-xs font-semibold text-brand-secondary transition hover:text-brand-primary hover:underline"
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
                      className="w-full rounded-xl border border-brand-border bg-brand-light/30 py-2.5 pl-10 pr-10 text-sm transition focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted transition hover:text-brand-dark"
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
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-primaryHover disabled:opacity-60"
                >
                  <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Quick Workspace Access in Demo Mode; Role Notice in Production */}
              {DEMO_MODE ? (
                <div className="mt-7 rounded-2xl border border-brand-border bg-brand-light/70 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                    Quick Workspace Access (Demo Mode)
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => quickDemoLogin('student')}
                      className="flex flex-col items-center gap-1 rounded-xl border border-brand-border bg-white px-2 py-2.5 text-xs font-semibold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
                    >
                      <UserCheck className="h-4 w-4 text-brand-secondary" />
                      Student
                    </button>
                    <button
                      type="button"
                      onClick={() => quickDemoLogin('instructor')}
                      className="flex flex-col items-center gap-1 rounded-xl border border-brand-border bg-white px-2 py-2.5 text-xs font-semibold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
                    >
                      <Shield className="h-4 w-4 text-brand-secondary" />
                      Instructor
                    </button>
                    <button
                      type="button"
                      onClick={() => quickDemoLogin('admin')}
                      className="flex flex-col items-center gap-1 rounded-xl border border-brand-border bg-white px-2 py-2.5 text-xs font-semibold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
                    >
                      <Lock className="h-4 w-4 text-brand-secondary" />
                      Admin
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-brand-border bg-brand-light/70 p-4 text-xs leading-relaxed text-brand-muted">
                  <strong className="text-brand-dark">Secure Role Routing:</strong>{' '}
                  Sign in with your registered email and password to route directly
                  to your Student, Instructor, or Admin portal.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
