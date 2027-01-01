import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  Landmark,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { usePlatform } from '@/context/PlatformContext';

const FEE_EXAMPLES = [
  { tuition: '₦40,000', fee: '₦10,000', duration: '6 Weeks – 2 Months' },
  { tuition: '₦50,000', fee: '₦12,500', duration: '8 Weeks (2 Months)' },
  { tuition: '₦60,000', fee: '₦15,000', duration: '10 Weeks (2.5 Months)' },
  { tuition: '₦80,000', fee: '₦20,000', duration: '12 Weeks (3 Months)' },
];

export const AttendancePolicyPage: React.FC = () => {
  const { cmsSettings } = usePlatform();

  return (
    <div className="bg-brand-light/40 pb-20">
      {/* Header Banner */}
      <section className="border-b border-brand-border bg-brand-dark py-14 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Courses
          </Link>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-accent">
            <ShieldCheck className="h-3.5 w-3.5" />
            Official Academic Policy
          </div>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Attendance, Timetable &amp; Missed-Class Fee Policy
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
            TECH565 SPHERE SKILLS maintains structured training schedules to
            ensure every learner completes their curriculum on time with high
            academic quality. This policy governs attendance expectations,
            2- and 3-month course timetables, and make-up session fees.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto mt-10 max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Executive Highlight */}
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 shadow-card">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
            <div>
              <h2 className="font-display text-lg font-extrabold text-amber-950">
                Key Policy Notice: 25% Missed-Class / Extension Fee
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-amber-950/90">
                If a course is scheduled to run for <strong>2 months, 3 months</strong>,
                or any other stated duration on its course page, students are
                required to attend classes strictly within that published
                timetable. Any student who misses scheduled classes during the
                stated period and requires make-up sessions, rescheduling, or a
                timetable extension will be required to pay an additional{' '}
                <strong>25% of the full course tuition fee</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Policy Sections */}
        <div className="space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card sm:p-8">
          <section>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-dark">
              <CalendarClock className="h-5 w-5 text-brand-primary" />
              1. Purpose &amp; Scope
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-muted">
              This policy applies to all students enrolled in TECH565 SPHERE
              SKILLS programs — including 2-month (8-week), 3-month (12-week),
              one-on-one mentorship, and hybrid cohort tracks. Because instructor
              time, lab access, and project review windows are reserved strictly
              for the duration of each stated timetable, consistent attendance is
              essential for both student success and fair resource allocation.
            </p>
          </section>

          <hr className="border-brand-border" />

          <section>
            <h2 className="font-display text-lg font-bold text-brand-dark">
              2. Stated Training Duration &amp; Published Timetable
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-brand-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" />
                <span>
                  Every course displays its official duration (e.g., 8 Weeks /
                  2 Months, 10 Weeks / 2.5 Months, or 12 Weeks / 3 Months) prior
                  to enrollment and during registration.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" />
                <span>
                  Your training period begins on your confirmed cohort or
                  mentorship start date and concludes on the stated end date.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" />
                <span>
                  Unexcused absences, personal delays, or missed appointments do
                  not automatically pause, freeze, or extend your training
                  timetable.
                </span>
              </li>
            </ul>
          </section>

          <hr className="border-brand-border" />

          <section>
            <h2 className="font-display text-lg font-bold text-brand-dark">
              3. Missed-Class &amp; Schedule Extension Fee (25% Tuition)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-muted">
              Students who miss scheduled class(es) during the stated timetable
              period and wish to recover those missed sessions or extend their
              training past the original end date must settle a{' '}
              <strong className="text-brand-dark">
                25% missed-class / rescheduling fee
              </strong>{' '}
              calculated from the standard tuition fee of the enrolled course.
            </p>

            {/* Illustrative Fee Table */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-brand-border">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
                  <tr>
                    <th className="px-4 py-3">Sample Course Duration</th>
                    <th className="px-4 py-3">Course Tuition Fee</th>
                    <th className="px-4 py-3">25% Missed-Class / Extension Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-brand-dark">
                  {FEE_EXAMPLES.map((row) => (
                    <tr key={row.tuition} className="hover:bg-brand-light/40">
                      <td className="px-4 py-3 font-medium">{row.duration}</td>
                      <td className="px-4 py-3">{row.tuition}</td>
                      <td className="px-4 py-3 font-bold text-amber-800">
                        {row.fee}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-brand-muted">
              Note: Actual tuition and corresponding 25% fee vary by course and
              are displayed on each individual course page.
            </p>
          </section>

          <hr className="border-brand-border" />

          <section>
            <h2 className="font-display text-lg font-bold text-brand-dark">
              4. Advance Notice &amp; Exceptional Circumstances
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-muted">
              We recognize that genuine, unforeseen emergencies (such as severe
              illness or bereavement) may occur. Students must notify their
              assigned instructor or the TECH565 Academic Office in writing{' '}
              <strong className="text-brand-dark">
                before the scheduled class begins
              </strong>{' '}
              and may be asked to provide supporting documentation. Requests for
              exceptional rescheduling or fee waivers are reviewed on a
              case-by-case basis and approved strictly at management&apos;s
              discretion.
            </p>
          </section>

          <hr className="border-brand-border" />

          <section>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-dark">
              <FileCheck2 className="h-5 w-5 text-brand-primary" />
              5. Payment Verification &amp; Certificate Eligibility
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-brand-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" />
                <span>
                  All applicable missed-class or extension fees must be paid to
                  the official TECH565 account and verified by an administrator
                  before make-up sessions are scheduled.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" />
                <span>
                  Students must complete required coursework, pass the final
                  examination, and have no outstanding attendance/extension fees
                  to qualify for final Certificate issuance.
                </span>
              </li>
            </ul>
            <div className="mt-4 rounded-xl border border-brand-border bg-brand-light/70 p-4 text-xs text-brand-dark">
              <p className="flex items-center gap-1.5 font-bold text-brand-primary">
                <Landmark className="h-4 w-4" />
                Official Payment Account
              </p>
              <p className="mt-1">
                Bank: <strong>Moniepoint</strong> &bull; Account Number:{' '}
                <strong>8103273004</strong> &bull; Account Name:{' '}
                <strong>TECH565SPHERESKILLS</strong>
              </p>
            </div>
          </section>

          <hr className="border-brand-border" />

          <section>
            <h2 className="font-display text-lg font-bold text-brand-dark">
              6. Questions &amp; Academic Support
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-muted">
              If you need to report an upcoming absence or discuss your course
              timetable, contact our Academic Coordination team:
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-brand-primary">
              <a
                href={`mailto:${cmsSettings.contactEmail}`}
                className="inline-flex items-center gap-2 hover:underline"
              >
                <Mail className="h-4 w-4" />
                {cmsSettings.contactEmail}
              </a>
              <a
                href={`tel:${cmsSettings.contactPhone}`}
                className="inline-flex items-center gap-2 hover:underline"
              >
                <Phone className="h-4 w-4" />
                {cmsSettings.contactPhone}
              </a>
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <p className="text-xs text-brand-muted">
            By enrolling in any TECH565 SPHERE SKILLS course, you acknowledge
            and agree to comply with this Attendance, Timetable &amp;
            Missed-Class Fee Policy.
          </p>
          <Link
            to="/register"
            className="rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white transition hover:bg-brand-primaryHover"
          >
            Proceed to Registration
          </Link>
        </div>
      </main>
    </div>
  );
};
