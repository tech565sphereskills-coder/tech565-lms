import React from 'react';
import { Award, CheckCircle2, Copy, ExternalLink, QrCode, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from './BrandLogo';

interface CertificateTemplateProps {
  studentName?: string;
  courseName?: string;
  trainingTopics?: string[];
  completionDate?: string;
  certificateNumber?: string;
  signatory?: string;
  signatoryRole?: string;
  compact?: boolean;
}

export const CertificateTemplate: React.FC<CertificateTemplateProps> = ({
  studentName = 'Chiamaka Okafor',
  courseName = 'Full-Stack Python & Django Engineering',
  trainingTopics = [
    'Core Programming & Architecture',
    'Practical Projects & Code Reviews',
    'AI-Assisted Continuous Assessments',
    'Final Certification Examination',
  ],
  completionDate = 'December 07, 2026',
  certificateNumber = 'TECH565-2026-PYT-00419',
  signatory = 'Engr. Micheal Eze',
  signatoryRole = 'Director of Engineering, TECH565 SPHERE SKILLS',
  compact = false,
}) => {
  return (
    <div
      id="printable-certificate"
      className={`relative overflow-hidden rounded-2xl border-2 border-brand-primary/25 bg-white shadow-card ${
        compact ? 'p-5 sm:p-7' : 'p-6 sm:p-10'
      }`}
    >
      {/* Subtle double geometric border accent matching TECH565 sphere palette */}
      <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-brand-secondary/25" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand-tint/60 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-brand-light blur-2xl" />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Top Header */}
        <div className="flex w-full flex-wrap items-center justify-between gap-4 border-b border-brand-border pb-4">
          <BrandLogo to="" size={compact ? 'sm' : 'md'} />
          <div className="flex items-center gap-2 rounded-full border border-brand-secondary/30 bg-brand-light px-3.5 py-1 text-xs font-semibold text-brand-primary">
            <ShieldCheck className="h-4 w-4 text-brand-secondary" />
            Official Verifiable Credential
          </div>
        </div>

        {/* Title */}
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-brand-secondary">
          TECH565 SPHERE SKILLS
        </p>
        <h3
          className={`mt-1.5 font-display font-extrabold text-brand-dark ${
            compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
          }`}
        >
          Certificate of Completion
        </h3>
        <p className="mt-3 text-sm text-brand-muted">
          This is to proudly certify that
        </p>

        {/* Student Name */}
        <div className="mt-2 border-b-2 border-brand-primary/30 px-6 pb-1.5">
          <p
            className={`font-display font-bold text-brand-primary ${
              compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            {studentName}
          </p>
        </div>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-brand-muted">
          has successfully fulfilled all instructional modules, practical project assessments, and the formal final examination in
        </p>

        {/* Course Name */}
        <p className="mt-2 font-display text-lg font-bold text-brand-dark sm:text-xl">
          {courseName}
        </p>

        {/* Training Topics */}
        <div className="mt-5 w-full max-w-2xl rounded-xl border border-brand-border bg-brand-light/70 p-4">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-brand-primary">
            Verified Training Topics & Competencies
          </p>
          <div className="grid grid-cols-1 gap-2 text-left sm:grid-cols-2">
            {trainingTopics.map((topic) => (
              <div
                key={topic}
                className="flex items-center gap-2 text-xs font-medium text-brand-ink"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand-secondary" />
                <span>{topic}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Metadata: Date, Seal, Signature, QR */}
        <div className="mt-7 grid w-full grid-cols-1 items-end gap-6 border-t border-brand-border pt-6 sm:grid-cols-3">
          {/* Completion Date & ID */}
          <div className="text-center sm:text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Completion Date
            </p>
            <p className="mt-0.5 text-sm font-bold text-brand-dark">
              {completionDate}
            </p>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Certificate ID
            </p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-brand-primary">
              {certificateNumber}
            </p>
          </div>

          {/* Official Seal & Signature */}
          <div className="flex flex-col items-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full border-2 border-brand-secondary bg-brand-tint text-brand-primary shadow-sm">
              <Award className="h-6 w-6" />
            </div>
            <div className="w-full max-w-[176px] border-b border-brand-ink/40 pb-1 text-center font-serif text-base italic text-brand-dark">
              {signatory}
            </div>
            <p className="mt-1 text-[11px] font-semibold text-brand-ink">
              {signatory}
            </p>
            <p className="text-[10px] text-brand-muted">{signatoryRole}</p>
          </div>

          {/* Verification Link & QR Badge */}
          <div className="flex flex-col items-center sm:items-end">
            <div className="flex flex-col items-center rounded-xl border border-brand-border bg-white p-2.5 shadow-sm">
              <QrCode className="h-12 w-12 text-brand-dark" strokeWidth={1.5} />
              <a
                href={`/verify-certificate?id=${encodeURIComponent(certificateNumber)}`}
                className="mt-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-brand-secondary hover:text-brand-primary"
              >
                Verify Credential
                <ExternalLink className="h-2.5 w-2.5 print:hidden" />
              </a>
              <button
                type="button"
                onClick={() => {
                  const verifyUrl = `${window.location.origin}/verify-certificate?id=${encodeURIComponent(certificateNumber)}`;
                  navigator.clipboard?.writeText(verifyUrl).catch(() => undefined);
                  toast.success('Verification link copied to clipboard!');
                }}
                className="mt-1 inline-flex items-center gap-1 rounded-md bg-brand-light px-2 py-0.5 text-[9px] font-semibold text-brand-primary hover:bg-brand-tint print:hidden"
              >
                <Copy className="h-2.5 w-2.5" />
                Copy Verify URL
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
