import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarClock, ChevronRight, FileText, ShieldAlert } from 'lucide-react';

interface AttendancePolicyCardProps {
  /** Course duration label, e.g. "8 Weeks" or "12 Weeks" */
  duration?: string;
  /** Course price label, e.g. "₦50,000" */
  price?: string;
  /** Compact fits sidebars & forms; full is used on course detail overview */
  variant?: 'compact' | 'full';
  showLink?: boolean;
}

function parseNairaAmount(price?: string): number | null {
  if (!price) return null;
  const digits = price.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const val = Number(digits);
  return Number.isFinite(val) && val > 0 ? val : null;
}

function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function formatDurationWithMonths(duration?: string): string {
  if (!duration) return '2–3 Months';
  const match = duration.match(/(\d+)\s*week/i);
  if (!match) return duration;
  const weeks = Number(match[1]);
  if (!weeks) return duration;
  const months = weeks / 4;
  if (Math.abs(months - Math.round(months)) < 0.05) {
    const rounded = Math.round(months);
    return `${duration} (approx. ${rounded} ${rounded === 1 ? 'Month' : 'Months'})`;
  }
  return `${duration} (approx. ${months.toFixed(1)} Months)`;
}

export const AttendancePolicyCard: React.FC<AttendancePolicyCardProps> = ({
  duration,
  price,
  variant = 'compact',
  showLink = true,
}) => {
  const numericPrice = parseNairaAmount(price);
  const feeAmount = numericPrice ? Math.round(numericPrice * 0.25) : null;
  const durationLabel = formatDurationWithMonths(duration);

  if (variant === 'compact') {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-brand-dark">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <CalendarClock className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Attendance &amp; Timetable Policy
            </p>
            <h3 className="mt-0.5 font-display text-sm font-bold text-brand-dark">
              Stated Duration: {durationLabel}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-amber-950/90">
              All classes run strictly within the published course timetable. Any
              student who misses scheduled classes during this period and requests
              make-up sessions, rescheduling, or an extension beyond the stated
              duration will incur a <strong>25% tuition fee</strong>
              {feeAmount !== null ? (
                <>
                  {' '}
                  (<strong>{formatNaira(feeAmount)}</strong> for this course).
                </>
              ) : (
                '.'
              )}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-amber-900/80">
              Unexcused absences do not pause the course timetable. Please notify
              your instructor in advance for verified emergencies.
            </p>
            {showLink && (
              <Link
                to="/attendance-policy"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-amber-800 transition hover:text-brand-primary hover:underline"
              >
                Read full Attendance Policy
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50/90 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Official Training Policy
            </p>
            <h3 className="font-display text-base font-bold text-brand-dark">
              Attendance, Timetable &amp; 25% Missed-Class Fee Policy
            </h3>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-bold text-amber-800">
          <CalendarClock className="h-3.5 w-3.5" />
          {durationLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
        <div className="rounded-xl border border-brand-border bg-brand-light/40 p-4">
          <p className="text-xs font-bold text-brand-dark">
            1. Stated Course Timetable
          </p>
          <p className="mt-1 text-xs leading-relaxed text-brand-muted">
            Programs scheduled for 2 or 3 months (or the duration stated on the
            course page) follow a fixed timetable. Students are expected to attend
            every scheduled session promptly.
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
            2. 25% Missed-Class Fee
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-950/90">
            Missing classes during the stated timetable period and requiring
            make-up instruction or a schedule extension attracts a mandatory{' '}
            <strong>25% fee of the course tuition</strong>
            {feeAmount !== null ? ` (${formatNaira(feeAmount)})` : ''}.
          </p>
        </div>

        <div className="rounded-xl border border-brand-border bg-brand-light/40 p-4">
          <p className="text-xs font-bold text-brand-dark">
            3. Advance Notice &amp; Emergencies
          </p>
          <p className="mt-1 text-xs leading-relaxed text-brand-muted">
            If you face a documented emergency, notify your instructor or the
            academic office prior to the class. Approval of any waiver is solely
            at TECH565 management&apos;s discretion.
          </p>
        </div>

        <div className="rounded-xl border border-brand-border bg-brand-light/40 p-4">
          <p className="text-xs font-bold text-brand-dark">
            4. Assessments &amp; Certification
          </p>
          <p className="mt-1 text-xs leading-relaxed text-brand-muted">
            Attendance compliance, completed coursework, and clearing any
            applicable make-up fees are required before final exam scheduling and
            certificate issuance.
          </p>
        </div>
      </div>

      {showLink && (
        <div className="flex items-center justify-between border-t border-brand-border bg-brand-light/40 px-6 py-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-brand-muted">
            <FileText className="h-3.5 w-3.5 text-brand-primary" />
            Effective for all active cohorts &amp; mentorship tracks
          </span>
          <Link
            to="/attendance-policy"
            className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline"
          >
            View Complete Policy
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
};
