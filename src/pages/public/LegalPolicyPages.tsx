import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, Mail, ShieldCheck } from 'lucide-react';
import { usePlatform } from '@/context/PlatformContext';

interface LegalSection {
  heading: string;
  body: string;
}

const LegalPageShell: React.FC<{
  badge: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  sections: LegalSection[];
}> = ({ badge, title, subtitle, effectiveDate, sections }) => {
  const { cmsSettings } = usePlatform();

  return (
    <div className="bg-brand-light/40 pb-20">
      <section className="border-b border-brand-border bg-brand-dark py-14 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-accent">
            <ShieldCheck className="h-3.5 w-3.5" />
            {badge}
          </div>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {subtitle}
          </p>
          <p className="mt-3 text-xs text-slate-400">
            Effective Date: {effectiveDate}
          </p>
        </div>
      </section>

      <main className="mx-auto mt-10 max-w-5xl space-y-5 px-4 sm:px-6 lg:px-8">
        <div className="space-y-6 rounded-2xl border border-brand-border bg-white p-6 shadow-card sm:p-8">
          {sections.map((sec, idx) => (
            <React.Fragment key={sec.heading}>
              {idx > 0 && <hr className="border-brand-border" />}
              <section>
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-dark">
                  <FileText className="h-4 w-4 text-brand-primary" />
                  {sec.heading}
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-brand-muted">
                  {sec.body}
                </p>
              </section>
            </React.Fragment>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-border bg-white p-5 shadow-card text-xs text-brand-muted">
          <span className="inline-flex items-center gap-2">
            <Mail className="h-4 w-4 text-brand-primary" />
            Questions? Contact{' '}
            <a
              href={`mailto:${cmsSettings.contactEmail}`}
              className="font-semibold text-brand-primary hover:underline"
            >
              {cmsSettings.contactEmail}
            </a>
          </span>
          <div className="flex flex-wrap items-center gap-4 font-semibold text-brand-primary">
            <Link to="/attendance-policy" className="hover:underline">
              Attendance Policy
            </Link>
            <Link to="/terms" className="hover:underline">
              Terms
            </Link>
            <Link to="/privacy" className="hover:underline">
              Privacy
            </Link>
            <Link to="/refund-policy" className="hover:underline">
              Refund Policy
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export const TermsOfServicePage: React.FC = () => (
  <LegalPageShell
    badge="Legal Agreement"
    title="Terms of Service"
    subtitle="Rules and expectations governing your use of the TECH565 SPHERE SKILLS learning management platform, courses, assessments, and certificates."
    effectiveDate="January 2027"
    sections={[
      {
        heading: '1. Acceptance of Terms',
        body: 'By creating an account, enrolling in a course, or using the TECH565 SPHERE SKILLS website, you agree to abide by these Terms of Service and our Attendance, Timetable & Missed-Class Fee Policy.',
      },
      {
        heading: '2. Accounts & Academic Integrity',
        body: 'Students must provide accurate registration details and keep login credentials confidential. Sharing accounts, plagiarizing assignments, or attempting to bypass timed examination controls may result in suspension or certificate revocation.',
      },
      {
        heading: '3. Course Access & Timetables',
        body: 'Every program follows its published duration (typically 2 or 3 months) and timetable. Missing scheduled classes and requesting make-up sessions or timetable extensions incurs a 25% tuition fee in accordance with the Attendance Policy.',
      },
      {
        heading: '4. Payments & Certificates',
        body: 'Tuition, certificate processing fees, and any applicable missed-class fees must be paid via approved TECH565 channels (Moniepoint 8103273004 — TECH565SPHERESKILLS, Paystack, or Flutterwave). Certificates are issued only after lesson completion, passing the final exam, and payment verification.',
      },
      {
        heading: '5. Intellectual Property',
        body: 'All course curricula, slides, videos, assessments, and platform software belong to TECH565 SPHERE SKILLS and may not be redistributed, resold, or copied without written permission.',
      },
    ]}
  />
);

export const PrivacyPolicyPage: React.FC = () => (
  <LegalPageShell
    badge="Data Protection"
    title="Privacy Policy"
    subtitle="How TECH565 SPHERE SKILLS collects, uses, protects, and stores your personal and academic information."
    effectiveDate="January 2027"
    sections={[
      {
        heading: '1. Information We Collect',
        body: 'We collect information you provide directly — including your name, email address, phone number, selected course, skill level, payment receipts, assignment submissions, examination results, and attendance/policy consent records.',
      },
      {
        heading: '2. How We Use Your Data',
        body: 'Your information is used strictly to manage your enrollment, deliver lessons and assessments, verify payments, record attendance compliance, issue verifiable certificates, and send important academic notifications.',
      },
      {
        heading: '3. Payment & Security',
        body: 'We do not store your debit/credit card details. Online payments are handled by certified gateways (Paystack / Flutterwave), and manual Moniepoint transfer receipts are restricted strictly to authorized administrators.',
      },
      {
        heading: '4. Certificate Verification',
        body: 'When someone enters a Certificate ID on our public verification page, only the minimum confirmation details (student name, course title, completion date, and certificate status) are displayed.',
      },
      {
        heading: '5. Your Rights & Contact',
        body: 'You may request updates to your profile details or inquire about your stored records by contacting our support team at tech565sphereskills@gmail.com.',
      },
    ]}
  />
);

export const RefundPolicyPage: React.FC = () => (
  <LegalPageShell
    badge="Billing & Enrollment"
    title="Refund & Deferment Policy"
    subtitle="Clear guidelines regarding tuition refunds, cohort deferments, and missed-class extension fees."
    effectiveDate="January 2027"
    sections={[
      {
        heading: '1. Tuition Refunds',
        body: 'Once a student has been granted access to the learning portal, live mentorship sessions, or course materials, tuition payments are generally non-refundable. Duplicate or erroneous verified payments will be refunded after reconciliation.',
      },
      {
        heading: '2. Cohort Deferment Requests',
        body: 'Students experiencing documented medical or family emergencies may request a one-time deferment in writing before their cohort begins. Approved deferments are scheduled at TECH565 management’s discretion based on seat availability.',
      },
      {
        heading: '3. Missed-Class & Extension Fee (25%)',
        body: 'Students who miss scheduled classes during the stated 2- or 3-month timetable period without an approved excuse and request make-up classes or an extension must pay 25% of the full course tuition before rescheduling.',
      },
      {
        heading: '4. Certificate Processing Fees',
        body: 'Certificate processing fees are non-refundable once the certificate PDF has been generated and issued.',
      },
    ]}
  />
);
