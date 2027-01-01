import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { contactService } from '@/services/endpoints';

const contactSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name'),
  email: z.string().email('Please enter a valid email address'),
  subject: z.string().min(3, 'Please enter a subject'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export const ContactPage: React.FC = () => {
  const { cmsSettings } = usePlatform();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (values: ContactFormValues) => {
    try {
      await contactService.submit({
        full_name: values.fullName,
        email: values.email,
        subject: values.subject,
        message: values.message,
      });
      toast.success(
        `Thank you, ${values.fullName}! Your message has been sent to TECH565 Admissions.`
      );
      reset();
    } catch {
      toast.error('Unable to submit your inquiry right now. Please try again.');
    }
  };

  return (
    <div className="bg-brand-light/40 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-secondary">
              Contact TECH565 SPHERE SKILLS
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
              Get in Touch With Admissions &amp; Support
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-brand-muted sm:text-base">
              Have questions about courses, tuition, one-on-one mentorship, or
              certificate verification? Reach out to our team.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-center gap-4 rounded-2xl border border-brand-border bg-white p-4 shadow-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-brand-muted">Email</p>
                  <p className="text-sm font-bold text-brand-dark">
                    {cmsSettings.contactEmail}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-brand-border bg-white p-4 shadow-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-brand-muted">Phone</p>
                  <p className="text-sm font-bold text-brand-dark">
                    {cmsSettings.contactPhone}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-brand-border bg-white p-4 shadow-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-brand-muted">Address</p>
                  <p className="text-sm font-bold text-brand-dark">
                    Abule Egba, Lagos, Nigeria
                  </p>
                </div>
              </div>

              <a
                href="https://wa.me/2348103273004?text=Hello%20TECH565%20SPHERE%20SKILLS%2C%20I%20would%20like%20to%20make%20a%20swift%20enquiry."
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-card transition hover:border-emerald-400"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366] text-white">
                    <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.07c-.24.69-1.41 1.32-1.95 1.4-.5.08-1.14.11-1.84-.11-.42-.13-.97-.31-1.67-.61-2.94-1.27-4.86-4.24-5.01-4.44-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.59.83 2.04.9 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.3.15.47.12.64-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.7-.17 1.39z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-800">
                      WhatsApp Swift Enquiry
                    </p>
                    <p className="text-sm font-bold text-emerald-950">
                      +2348103273004
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-700">
                  Chat Now →
                </span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-2xl border border-brand-border bg-white p-6 shadow-card sm:p-8"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-brand-dark">
                    Full Name
                  </label>
                  <input
                    {...register('fullName')}
                    placeholder="Enter your full name"
                    className="mt-1.5 w-full rounded-xl border border-brand-border px-4 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-dark">
                    Email Address
                  </label>
                  <input
                    {...register('email')}
                    type="email"
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-brand-border px-4 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-brand-dark">
                  Subject
                </label>
                <input
                  {...register('subject')}
                  placeholder="Course enquiry, mentorship, certificate support..."
                  className="mt-1.5 w-full rounded-xl border border-brand-border px-4 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
                />
                {errors.subject && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.subject.message}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-brand-dark">
                  Message
                </label>
                <textarea
                  {...register('message')}
                  rows={5}
                  placeholder="Tell us how we can assist you..."
                  className="mt-1.5 w-full rounded-xl border border-brand-border px-4 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.message.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-primary px-6 py-3 text-sm font-semibold text-white hover:bg-brand-primaryHover disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
