import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { COURSES } from '@/data/courses';
import { useAuth } from '@/context/AuthContext';
import { usePlatform } from '@/context/PlatformContext';
import { AttendancePolicyCard } from '@/components/common/AttendancePolicyCard';

const registerSchema = z
  .object({
    firstName: z.string().min(2, 'First name is required'),
    lastName: z.string().min(2, 'Last name is required'),
    email: z.string().email('Please enter a valid email address'),
    phoneNumber: z
      .string()
      .min(8, 'Please enter a valid phone number')
      .max(20, 'Phone number is too long'),
    courseId: z.string().min(1, 'Please select a primary course'),
    skillLevel: z.enum(['Beginner', 'Intermediate', 'Advanced'], {
      errorMap: () => ({
        message: 'Please select Beginner, Intermediate, or Advanced',
      }),
    }),
    learningPreference: z.enum([
      'Self-Paced',
      'One-on-One Mentorship',
      'Hybrid Cohort',
    ]),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    acceptPolicy: z.literal(true, {
      errorMap: () => ({
        message: 'You must acknowledge the Attendance & Timetable Policy to register',
      }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialCourse = searchParams.get('course') || 'course-1';
  const paramLevel = searchParams.get('level');
  const initialLevel =
    paramLevel === 'Beginner' ||
    paramLevel === 'Intermediate' ||
    paramLevel === 'Advanced'
      ? paramLevel
      : undefined;

  const { registerStudent } = useAuth();
  const { enrollInCourse, courses } = usePlatform();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const availableCourses = courses.length > 0 ? courses : COURSES;

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      courseId: initialCourse,
      skillLevel: initialLevel,
      learningPreference: 'One-on-One Mentorship',
    },
  });

  useEffect(() => {
    if (courses.length > 0 && !courses.some((c) => c.id === watch('courseId'))) {
      setValue('courseId', courses[0].id);
    }
  }, [courses, setValue, watch]);

  const watchedCourseId = watch('courseId');
  const watchedLevel = watch('skillLevel');
  const watchedPreference = watch('learningPreference');
  const selectedCourse =
    courses.find((c) => c.id === watchedCourseId) || courses[0] || COURSES[0];

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const regMeta = await registerStudent({
        first_name: values.firstName,
        last_name: values.lastName,
        email: values.email,
        phone_number: values.phoneNumber,
        learning_preference: values.learningPreference,
        skill_level: values.skillLevel,
        course_id: values.courseId,
        password: values.password,
        password_confirmation: values.confirmPassword,
        accept_policy: values.acceptPolicy,
        policy_version: '2026.1',
      });
      toast.success(
        regMeta.email_delivery_mode === 'console'
          ? 'Registration submitted! An administrator must approve your account before you can log in.'
          : 'Registration submitted! Check your email inbox (or Spam folder) for your 6-digit verification code.'
      );
      navigate(`/verify-email?email=${encodeURIComponent(values.email)}`, {
        state: {
          devCode: regMeta.dev_verification_code,
          deliveryMode: regMeta.email_delivery_mode,
        },
      });
    } catch (err: unknown) {
      const axiosMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message;
      toast.error(
        axiosMsg || 'Could not complete registration. Please check your details and try again.'
      );
    }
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
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-brand-primary hover:underline"
            >
              Student Login
            </Link>
          </p>
        </div>

        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-brand-border/90 bg-white shadow-cardHover lg:grid-cols-12">
          {/* Left Panel: Brand & Live Selected Track Summary */}
          <aside className="flex flex-col justify-between bg-gradient-to-br from-brand-dark via-[#0D2A52] to-brand-primary p-6 text-white sm:p-8 lg:col-span-5 lg:p-9">
            <div>
              <div className="flex items-center justify-between gap-2">
                <BrandLogo to="/" size="sm" onDark />
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-accent">
                  Admissions
                </span>
              </div>
              <h1 className="mt-6 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                Student Registration
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-sky-100/90">
                Create your TECH565 account and choose your technology learning
                track.
              </p>

              {/* Live Selected Course Preview Card */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-white/15 bg-white/10 backdrop-blur-sm">
                <img
                  src={selectedCourse.image_url}
                  alt={selectedCourse.title}
                  className="h-32 w-full object-cover sm:h-36"
                />
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-brand-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-accent">
                      {selectedCourse.category}
                    </span>
                    <span className="text-xs font-extrabold text-white">
                      {selectedCourse.price}
                    </span>
                  </div>
                  <p className="mt-2 font-display text-base font-bold text-white">
                    {selectedCourse.title}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-sky-100">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-brand-accent" />
                      {selectedCourse.duration}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-brand-accent" />
                      {watchedLevel || 'Choose Level'}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-sky-200">
                    Mode: <strong className="text-white">{watchedPreference}</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-2.5 border-t border-white/15 pt-5 text-xs text-sky-100">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-accent" />
                <span>Guided by Oludare Micheal &amp; senior engineers</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-accent" />
                <span>Hands-on Monaco coding assessments</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-accent" />
                <span>Official verifiable Certificate of Completion</span>
              </div>
            </div>
          </aside>

          {/* Right Panel: Structured 3-Section Form */}
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Section 1: Personal Information */}
              <div>
                <div className="mb-4 flex items-center gap-2 border-b border-brand-border pb-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-tint text-[11px] font-bold text-brand-primary">
                    1
                  </span>
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-brand-dark">
                    Personal Information
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-brand-dark">
                      First Name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                      <input
                        {...register('firstName')}
                        placeholder="e.g. Chiamaka"
                        className="w-full rounded-xl border border-brand-border bg-brand-light/30 py-2.5 pl-10 pr-3.5 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
                      />
                    </div>
                    {errors.firstName && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.firstName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-dark">
                      Last Name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                      <input
                        {...register('lastName')}
                        placeholder="e.g. Okafor"
                        className="w-full rounded-xl border border-brand-border bg-brand-light/30 py-2.5 pl-10 pr-3.5 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
                      />
                    </div>
                    {errors.lastName && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.lastName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-dark">
                      Email Address
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                      <input
                        {...register('email')}
                        type="email"
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-brand-border bg-brand-light/30 py-2.5 pl-10 pr-3.5 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-dark">
                      Phone Number
                    </label>
                    <div className="relative mt-1.5">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                      <input
                        {...register('phoneNumber')}
                        placeholder="+234 800 000 0000"
                        className="w-full rounded-xl border border-brand-border bg-brand-light/30 py-2.5 pl-10 pr-3.5 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
                      />
                    </div>
                    {errors.phoneNumber && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.phoneNumber.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Program & Learning Track */}
              <div>
                <div className="mb-4 flex items-center gap-2 border-b border-brand-border pb-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-tint text-[11px] font-bold text-brand-primary">
                    2
                  </span>
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-brand-dark">
                    Course &amp; Learning Track
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-brand-dark">
                      Course Selection
                    </label>
                    <select
                      {...register('courseId')}
                      className="mt-1.5 w-full rounded-xl border border-brand-border bg-brand-light/30 px-3.5 py-2.5 text-sm transition focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
                    >
                      {availableCourses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} — {c.category} ({c.price})
                        </option>
                      ))}
                    </select>
                    {errors.courseId && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.courseId.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="skillLevel"
                        className="block text-xs font-semibold text-brand-dark"
                      >
                        Course Level
                      </label>
                      <select
                        id="skillLevel"
                        {...register('skillLevel')}
                        defaultValue={initialLevel ?? ''}
                        className="mt-1.5 w-full rounded-xl border border-brand-border bg-brand-light/30 px-3.5 py-2.5 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
                      >
                        <option value="" disabled>
                          Select level...
                        </option>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                      {errors.skillLevel && (
                        <p className="mt-1 text-xs text-rose-600">
                          {errors.skillLevel.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-brand-dark">
                        Learning Preference
                      </label>
                      <select
                        {...register('learningPreference')}
                        className="mt-1.5 w-full rounded-xl border border-brand-border bg-brand-light/30 px-3.5 py-2.5 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
                      >
                        <option value="One-on-One Mentorship">
                          One-on-One Mentorship
                        </option>
                        <option value="Hybrid Cohort">Hybrid Cohort</option>
                        <option value="Self-Paced">Self-Paced</option>
                      </select>
                      {errors.learningPreference && (
                        <p className="mt-1 text-xs text-rose-600">
                          {errors.learningPreference.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Account Security */}
              <div>
                <div className="mb-4 flex items-center gap-2 border-b border-brand-border pb-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-tint text-[11px] font-bold text-brand-primary">
                    3
                  </span>
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-brand-dark">
                    Account Security
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-brand-dark">
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                      <input
                        {...register('password')}
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Min. 8 characters"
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

                  <div>
                    <label className="block text-xs font-semibold text-brand-dark">
                      Confirm Password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                      <input
                        {...register('confirmPassword')}
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Repeat password"
                        className="w-full rounded-xl border border-brand-border bg-brand-light/30 py-2.5 pl-10 pr-10 text-sm transition focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((s) => !s)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted transition hover:text-brand-dark"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <AttendancePolicyCard
                duration={selectedCourse.duration}
                price={selectedCourse.price}
                variant="compact"
              />

              <div>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-brand-ink">
                  <input
                    {...register('acceptPolicy')}
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-brand-border text-brand-primary focus:ring-brand-primary"
                  />
                  <span>
                    I have read and agree to the{' '}
                    <Link
                      to="/attendance-policy"
                      target="_blank"
                      className="font-semibold text-brand-primary hover:underline"
                    >
                      TECH565 Attendance &amp; Timetable Policy
                    </Link>
                    , including the <strong>25% tuition fee</strong> for missed
                    classes requiring make-up sessions or extension beyond the
                    stated course duration.
                  </span>
                </label>
                {errors.acceptPolicy && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {errors.acceptPolicy.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-primaryHover disabled:opacity-60"
              >
                <span>
                  {isSubmitting ? 'Creating Account...' : 'Create Student Account'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
