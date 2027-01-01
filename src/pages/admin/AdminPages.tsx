import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Download,
  Eye,
  Landmark,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserCog,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { COURSE_CATEGORIES } from '@/data/courses';
import { USE_MOCK_API } from '@/services/api';
import {
  analyticsService,
  authService,
  certificateService,
  contactService,
  enrollmentService,
  paymentService,
} from '@/services/endpoints';
import { Course, CourseCategory, CourseLevel, User } from '@/types';
import { ChangePasswordCard } from '@/components/common/ChangePasswordCard';
import { StudentOnboardingModal } from './StudentOnboardingModal';

const ANALYTICS_DATA = [
  { month: 'Aug', students: 84, certs: 32 },
  { month: 'Sep', students: 112, certs: 48 },
  { month: 'Oct', students: 145, certs: 64 },
  { month: 'Nov', students: 178, certs: 82 },
  { month: 'Dec', students: 215, certs: 96 },
];

export const AdminOverviewPage: React.FC = () => {
  const {
    courses,
    students,
    instructors,
    assignments,
    submissions,
    exams,
    certificates,
  } = usePlatform();
  const [liveOverview, setLiveOverview] = useState<Record<
    string,
    Record<string, unknown>
  > | null>(null);

  useEffect(() => {
    if (USE_MOCK_API) return;
    let active = true;
    analyticsService
      .getAdminDashboard()
      .then((dash) => {
        if (active && dash && typeof dash.overview === 'object') {
          setLiveOverview(
            dash.overview as Record<string, Record<string, unknown>>
          );
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const pendingSubs = Number(
    liveOverview?.assignments?.pending_manual_grading ??
      submissions.filter((s) => s.status === 'pending_review').length
  );
  const pendingPayments = Number(
    liveOverview?.payments?.under_review ??
      certificates.filter((c) => c.payment_status === 'pending_verification')
        .length
  );
  const approvedCerts = Number(
    liveOverview?.certificates?.issued ??
      certificates.filter((c) => c.payment_status === 'approved').length
  );

  const liveChartData = (() => {
    if (USE_MOCK_API) return ANALYTICS_DATA;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const buckets = new Map<string, { month: string; students: number; certs: number }>();
    const addMonth = (iso?: string) => {
      if (!iso) return null;
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return null;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`;
      if (!buckets.has(key)) buckets.set(key, { month: label, students: 0, certs: 0 });
      return key;
    };
    students.forEach((s) => {
      const k = addMonth(s.joined_at);
      if (k) buckets.get(k)!.students += 1;
    });
    certificates
      .filter((c) => c.payment_status === 'approved')
      .forEach((c) => {
        const k = addMonth(c.completion_date);
        if (k) buckets.get(k)!.certs += 1;
      });
    const sorted = Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);
    if (sorted.length > 0) return sorted;
    const now = new Date();
    return [
      {
        month: `${monthNames[now.getMonth()]} ${String(now.getFullYear()).slice(-2)}`,
        students: Number(liveOverview?.users?.active_students ?? students.length),
        certs: approvedCerts,
      },
    ];
  })();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-brand-dark p-6 text-white shadow-soft sm:p-7">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">
          TECH565 SPHERE SKILLS • Executive Control
        </span>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
          Administrator Dashboard Overview
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Platform-wide metrics across students, instructors, courses,
          assessments, examinations, and certificate payment verification.
        </p>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total / Active Students',
            value: `${students.length} / ${
              students.filter((s) => s.status === 'active').length
            }`,
            icon: Users,
          },
          {
            label: 'Total Instructors',
            value: instructors.length,
            icon: UserCog,
          },
          {
            label: 'Total Courses',
            value: courses.length,
            icon: BookOpen,
          },
          {
            label: 'Assignments / Pending Subs',
            value: `${assignments.length} / ${pendingSubs}`,
            icon: ClipboardCheck,
          },
          {
            label: 'Exam Pass Rate',
            value: `${Math.round(
              (exams.filter((e) => e.passed).length /
                Math.max(1, exams.length)) *
                100
            )}%`,
            icon: CheckCircle2,
          },
          {
            label: 'Approved Certificates',
            value: approvedCerts,
            icon: Award,
          },
          {
            label: 'Pending Payment Reviews',
            value: pendingPayments,
            icon: Landmark,
          },
          {
            label: 'Total Certificates Tracked',
            value: certificates.length,
            icon: DollarSign,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-muted">
                  {item.label}
                </span>
                <Icon className="h-4 w-4 text-brand-primary" />
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-brand-dark">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Enrollment & Certification Analytics */}
      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
        <h2 className="font-display text-lg font-bold text-brand-dark">
          Platform Growth & Certification Statistics
        </h2>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={liveChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6F5FC" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar
                dataKey="students"
                name="Active Students"
                fill="#0056A6"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="certs"
                name="Certificates Issued"
                fill="#00BFEA"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export const AdminAnalyticsPage: React.FC = () => {
  const { courses, certificates, students } = usePlatform();

  const categoryData = COURSE_CATEGORIES.map((cat) => ({
    name: cat.split(' ')[0],
    courses: courses.filter((c) => c.category === cat).length,
  }));

  const exportCsvReport = () => {
    const headers = [
      'Certificate_ID',
      'Student_Name',
      'Student_Email',
      'Course',
      'Payment_Status',
      'Completion_Date',
    ];
    const rows = certificates.map((c) => [
      c.certificate_number,
      `"${c.student_name}"`,
      c.student_email,
      `"${c.course_name}"`,
      c.payment_status,
      `"${c.completion_date}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'tech565-platform-report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Exported tech565-platform-report.csv');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Reports &amp; Platform Analytics
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Monitor course distribution, certification volume, and export CSV
            audit reports.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsvReport}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-primaryHover"
        >
          <Download className="h-4 w-4" />
          Export CSV Report
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <h2 className="font-display text-base font-bold text-brand-dark">
            Courses per Category ({courses.length} Total)
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6F5FC" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="courses"
                  name="Courses"
                  fill="#0099D6"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <h2 className="font-display text-base font-bold text-brand-dark">
            Active Snapshot ({students.length} Students)
          </h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between rounded-xl bg-brand-light p-3.5">
              <span className="text-brand-muted">Approved Certificates</span>
              <span className="font-bold text-emerald-700">
                {certificates.filter((c) => c.payment_status === 'approved').length}
              </span>
            </div>
            <div className="flex justify-between rounded-xl bg-brand-light p-3.5">
              <span className="text-brand-muted">Pending Moniepoint Verification</span>
              <span className="font-bold text-amber-700">
                {
                  certificates.filter(
                    (c) => c.payment_status === 'pending_verification'
                  ).length
                }
              </span>
            </div>
            <div className="flex justify-between rounded-xl bg-brand-light p-3.5">
              <span className="text-brand-muted">Unpaid / In Progress</span>
              <span className="font-bold text-brand-dark">
                {certificates.filter((c) => c.payment_status === 'unpaid').length}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminPaymentVerificationPage: React.FC = () => {
  const {
    certificates,
    enrollments,
    courses,
    tuitionReceipts,
    adminUpdatePaymentStatus,
    adminUpdateTuitionStatus,
  } = usePlatform();
  const [tab, setTab] = useState<
    'certificates' | 'tuition' | 'missed_class' | 'enrollments'
  >('certificates');
  const [certificateFeeInput, setCertificateFeeInput] = useState('0');
  const [livePayments, setLivePayments] = useState<
    Array<Record<string, unknown>>
  >([]);
  const [previewReceipt, setPreviewReceipt] = useState<{
    url: string;
    filename: string;
    studentName: string;
  } | null>(null);
  const tuitionList = Object.values(tuitionReceipts);
  const liveTuitionPayments = livePayments.filter(
    (p) => String(p.purpose) === 'course'
  );
  const liveMissedClassPayments = livePayments.filter(
    (p) => String(p.purpose) === 'missed_class_fee'
  );

  const handleRefreshLivePayments = async () => {
    if (USE_MOCK_API) return;
    const payments = await paymentService.adminListPayments().catch(() => []);
    if (Array.isArray(payments)) setLivePayments(payments);
  };

  const resolveReceiptUrl = (rawUrl: string) => {
    if (!rawUrl) return '';
    if (rawUrl.startsWith('http')) return rawUrl;
    const base = (
      import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
    ).replace(/\/api\/v1\/?$/, '');
    return `${base}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
  };

  useEffect(() => {
    if (USE_MOCK_API) return;
    let active = true;
    Promise.all([
      paymentService.adminGetSettings().catch(() => null),
      paymentService.adminListPayments().catch(() => []),
    ]).then(([settings, payments]) => {
      if (!active) return;
      if (settings?.certificate_fee !== undefined) {
        setCertificateFeeInput(String(settings.certificate_fee));
      }
      if (Array.isArray(payments)) {
        setLivePayments(payments);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveCertificateFee = async () => {
    if (USE_MOCK_API) {
      toast.success(`Certificate fee preview set to ₦${certificateFeeInput}`);
      return;
    }
    try {
      await paymentService.adminUpdateSettings(certificateFeeInput);
      toast.success('Official certificate fee saved in database.');
    } catch {
      toast.error('Failed to update certificate fee.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Payment Verification (Moniepoint)
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Inspect student transfer receipts to Moniepoint (8103273004 —
            TECH565SPHERESKILLS) for certificates and course tuition.
          </p>
        </div>

        <div className="flex flex-wrap rounded-xl border border-brand-border bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('certificates')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'certificates'
                ? 'bg-brand-primary text-white'
                : 'text-brand-muted hover:text-brand-dark'
            }`}
          >
            Certificate Fees ({certificates.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('tuition')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'tuition'
                ? 'bg-brand-primary text-white'
                : 'text-brand-muted hover:text-brand-dark'
            }`}
          >
            Course Tuition ({USE_MOCK_API ? tuitionList.length : liveTuitionPayments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('missed_class')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'missed_class'
                ? 'bg-brand-primary text-white'
                : 'text-brand-muted hover:text-brand-dark'
            }`}
          >
            25% Missed-Class Fees ({liveMissedClassPayments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('enrollments')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'enrollments'
                ? 'bg-brand-primary text-white'
                : 'text-brand-muted hover:text-brand-dark'
            }`}
          >
            Enrollments ({enrollments.length})
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-border bg-white p-4 shadow-card">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
            Certificate Fee Configuration (Moniepoint 8103273004)
          </p>
          <p className="text-xs text-brand-muted">
            Students can initialize certificate payments only once a non-zero fee is set.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            value={certificateFeeInput}
            onChange={(e) => setCertificateFeeInput(e.target.value)}
            aria-label="Certificate Fee"
            className="w-36 rounded-xl border border-brand-border bg-brand-light/40 px-3 py-2 text-sm font-semibold text-brand-dark focus:border-brand-primary focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleSaveCertificateFee()}
            className="rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
          >
            Save Fee
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-brand-border bg-brand-tint/40 px-5 py-3.5 text-xs text-brand-dark">
        <span className="font-bold text-brand-primary">Automated Gateways Ready:</span>{' '}
        Paystack and Flutterwave checkout &amp; webhook endpoints are active on the backend (
        <code className="rounded bg-white px-1.5 py-0.5">/api/v1/payments/checkout/</code>,{' '}
        <code className="rounded bg-white px-1.5 py-0.5">/webhooks/paystack/</code>,{' '}
        <code className="rounded bg-white px-1.5 py-0.5">/webhooks/flutterwave/</code>). Add{' '}
        <code>PAYSTACK_SECRET_KEY</code> or <code>FLUTTERWAVE_SECRET_KEY</code> in{' '}
        <code>backend/.env</code> to enable instant automated payment verification.
      </div>

      {tab === 'certificates' ? (
        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
              <tr>
                <th className="px-5 py-3.5">Certificate ID</th>
                <th className="px-5 py-3.5">Student</th>
                <th className="px-5 py-3.5">Course</th>
                <th className="px-5 py-3.5">Uploaded Receipt</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {certificates.map((cert) => {
                const matchedPayment = livePayments.find(
                  (p) =>
                    String(p.certificate) === cert.id ||
                    String(p.certificate_identifier) === cert.certificate_number
                );
                const paymentTargetId = matchedPayment
                  ? String(matchedPayment.id)
                  : cert.id;
                return (
                <tr key={cert.id} className="hover:bg-brand-light/40">
                  <td className="px-5 py-4 font-mono text-xs font-bold text-brand-primary">
                    {cert.certificate_number}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-brand-dark">
                      {cert.student_name}
                    </p>
                    <p className="text-xs text-brand-muted">
                      {cert.student_email}
                    </p>
                  </td>
                  <td className="px-5 py-4">{cert.course_name}</td>
                  <td className="px-5 py-4 text-xs">
                    {(() => {
                      const receipts = Array.isArray(matchedPayment?.receipts)
                        ? (matchedPayment.receipts as Array<Record<string, unknown>>)
                        : [];
                      const firstReceipt = receipts[0];
                      const rawUrl = String(firstReceipt?.receipt_file ?? '');
                      const fullUrl = rawUrl
                        ? rawUrl.startsWith('http')
                          ? rawUrl
                          : `${(import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/api\/v1\/?$/, '')}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`
                        : '';
                      const fname = String(
                        firstReceipt?.original_filename ?? cert.receipt_filename ?? ''
                      );
                      if (!fullUrl && !fname) {
                        return <span className="text-brand-muted">No receipt uploaded</span>;
                      }
                      return (
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-mono text-brand-muted">{fname || 'Receipt'}</span>
                          {fullUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewReceipt({
                                  url: fullUrl,
                                  filename: fname || 'Payment Receipt',
                                  studentName: cert.student_name,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-bold text-brand-primary hover:bg-brand-primary hover:text-white"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview Receipt
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                        cert.payment_status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : cert.payment_status === 'pending_verification'
                          ? 'bg-amber-50 text-amber-700'
                          : cert.payment_status === 'rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cert.payment_status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!USE_MOCK_API) {
                            await certificateService
                              .updatePaymentStatus(
                                paymentTargetId,
                                'approved',
                                'Approved by TECH565 Admin'
                              )
                              .catch(() => undefined);
                          }
                          adminUpdatePaymentStatus(cert.id, 'approved');
                          toast.success(
                            `Approved payment & unlocked certificate for ${cert.student_name}`
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!USE_MOCK_API) {
                            await certificateService
                              .updatePaymentStatus(
                                paymentTargetId,
                                'rejected',
                                'Receipt could not be verified'
                              )
                              .catch(() => undefined);
                          }
                          adminUpdatePaymentStatus(cert.id, 'rejected');
                          toast.warning(
                            `Marked payment rejected for ${cert.student_name}`
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
          </tbody>
          </table>
        </div>
      ) : tab === 'enrollments' ? (
        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
              <tr>
                <th className="px-5 py-3.5">Enrollment ID</th>
                <th className="px-5 py-3.5">Course</th>
                <th className="px-5 py-3.5">Progress</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {enrollments.map((enr) => {
                const courseTitle =
                  courses.find((c) => c.id === enr.course_id)?.title ??
                  enr.course_id;
                return (
                  <tr key={enr.id} className="hover:bg-brand-light/40">
                    <td className="px-5 py-4 font-mono text-xs text-brand-muted">
                      {enr.id.slice(0, 12)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-brand-dark">
                      {courseTitle}
                    </td>
                    <td className="px-5 py-4 text-xs">{enr.progress_percentage}%</td>
                    <td className="px-5 py-4 text-xs font-bold capitalize">
                      {enr.status.replace(/_/g, ' ')}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await enrollmentService
                              .decideEnrollment(enr.id, 'approve')
                              .catch(() => undefined);
                            toast.success(`Approved enrollment for ${courseTitle}`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await enrollmentService
                              .decideEnrollment(
                                enr.id,
                                'reject',
                                'Rejected by administrator'
                              )
                              .catch(() => undefined);
                            toast.warning(`Rejected enrollment for ${courseTitle}`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
          </table>
        </div>
      ) : tab === 'missed_class' || (tab === 'tuition' && !USE_MOCK_API) ? (
        (() => {
          const rows =
            tab === 'missed_class' ? liveMissedClassPayments : liveTuitionPayments;
          const emptyMsg =
            tab === 'missed_class'
              ? 'No 25% missed-class / extension fee payments yet. Marking a class Absent in Attendance automatically generates one here.'
              : 'No course tuition payments submitted yet. Students can pay or upload transfer receipts from any course detail page.';
          if (rows.length === 0) {
            return (
              <div className="rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center text-sm text-brand-muted">
                {emptyMsg}
              </div>
            );
          }
          return (
            <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Course</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Receipt</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {rows.map((p) => {
                    const pid = String(p.id);
                    const pStatus = String(p.status ?? 'pending');
                    const pEmail = String(p.student_email ?? '');
                    const pCourse = String(p.course_title ?? '');
                    const receipts = Array.isArray(p.receipts)
                      ? (p.receipts as Array<Record<string, unknown>>)
                      : [];
                    const firstReceipt = receipts[0];
                    const fullUrl = resolveReceiptUrl(
                      String(firstReceipt?.receipt_file ?? '')
                    );
                    const fname = String(firstReceipt?.original_filename ?? '');
                    return (
                      <tr key={pid} className="hover:bg-brand-light/40">
                        <td className="px-5 py-4 text-xs font-semibold text-brand-dark">
                          {pEmail}
                        </td>
                        <td className="px-5 py-4 text-xs font-bold text-brand-primary">
                          {pCourse || '—'}
                        </td>
                        <td className="px-5 py-4 text-xs font-bold text-brand-dark">
                          ₦{Number(p.amount ?? 0).toLocaleString()}
                        </td>
                        <td className="px-5 py-4 text-xs">
                          {fullUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewReceipt({
                                  url: fullUrl,
                                  filename: fname || 'Payment Receipt',
                                  studentName: pEmail,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-bold text-brand-primary hover:bg-brand-primary hover:text-white"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview Receipt
                            </button>
                          ) : (
                            <span className="text-brand-muted">
                              {fname || 'No receipt uploaded'}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                              pStatus === 'approved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : pStatus === 'rejected'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {pStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={pStatus === 'approved' || pStatus !== 'under_review'}
                              onClick={async () => {
                                try {
                                  await certificateService.updatePaymentStatus(pid, 'approved');
                                  toast.success('Payment approved.');
                                  await handleRefreshLivePayments();
                                } catch {
                                  toast.error('Could not approve payment.');
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={pStatus === 'approved' || pStatus === 'rejected'}
                              onClick={async () => {
                                try {
                                  await certificateService.updatePaymentStatus(
                                    pid,
                                    'rejected',
                                    'Receipt could not be verified.'
                                  );
                                  toast.warning('Payment rejected.');
                                  await handleRefreshLivePayments();
                                } catch {
                                  toast.error('Could not reject payment.');
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()
      ) : tuitionList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center text-sm text-brand-muted">
          No course tuition receipts uploaded yet. Students can upload transfer
          receipts from any course detail page.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
              <tr>
                <th className="px-5 py-3.5">Course</th>
                <th className="px-5 py-3.5">Uploaded Receipt</th>
                <th className="px-5 py-3.5">Uploaded At</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {tuitionList.map((rec) => (
                <tr key={rec.courseId} className="hover:bg-brand-light/40">
                  <td className="px-5 py-4 font-bold text-brand-dark">
                    {rec.courseTitle}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-brand-muted">
                    {rec.filename}
                  </td>
                  <td className="px-5 py-4 text-xs text-brand-muted">
                    {rec.uploadedAt}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                        rec.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : rec.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {rec.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          adminUpdateTuitionStatus(rec.courseId, 'approved');
                          toast.success(`Approved tuition for ${rec.courseTitle}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          adminUpdateTuitionStatus(rec.courseId, 'rejected');
                          toast.warning(`Rejected tuition for ${rec.courseTitle}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
          </table>
        </div>
      )}
      {previewReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-cardHover">
            <div className="flex items-center justify-between border-b border-brand-border px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-bold text-brand-dark">
                  Receipt Preview — {previewReceipt.studentName}
                </h2>
                <p className="font-mono text-xs text-brand-muted">
                  {previewReceipt.filename}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewReceipt.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-brand-border px-3 py-1.5 text-xs font-semibold text-brand-primary hover:border-brand-primary"
                >
                  <Download className="h-3.5 w-3.5" />
                  Open Original
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewReceipt(null)}
                  className="rounded-lg p-1.5 text-brand-muted hover:bg-brand-light"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4">
              {previewReceipt.filename.toLowerCase().endsWith('.pdf') ||
              previewReceipt.url.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  title={previewReceipt.filename}
                  src={previewReceipt.url}
                  className="h-[68vh] w-full rounded-xl border border-brand-border bg-white"
                />
              ) : (
                <img
                  src={previewReceipt.url}
                  alt={previewReceipt.filename}
                  className="mx-auto max-h-[68vh] rounded-xl border border-brand-border bg-white object-contain shadow-sm"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminDataTablePage: React.FC<{
  entity: 'students' | 'instructors' | 'courses' | 'categories';
}> = ({ entity }) => {
  const {
    courses,
    students,
    instructors,
    enrollments,
    assignments,
    exams,
    certificates,
    addCourse,
    updateCourse,
    provisionUserAccount,
    toggleDirectoryUserStatus,
    removeDirectoryUser,
    refreshDirectory,
    isHydrating,
    syncError,
  } = usePlatform();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 8;

  // Course Modal State
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [cTitle, setCTitle] = useState('');
  const [cCategory, setCCategory] = useState<CourseCategory>(
    'Programming Languages'
  );
  const [cLevel, setCLevel] = useState<CourseLevel>('Beginner');
  const [cPrice, setCPrice] = useState('₦50,000');
  const [cDuration, setCDuration] = useState('8 Weeks');
  const [cDesc, setCDesc] = useState('');

  // User Modal State
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [uFirst, setUFirst] = useState('');
  const [uLast, setULast] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPhone, setUPhone] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState<'student' | 'instructor' | 'admin'>(
    entity === 'instructors' ? 'instructor' : 'student'
  );
  const [creatingUser, setCreatingUser] = useState(false);
  const [refreshingDir, setRefreshingDir] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | User['status']>('all');
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<User | null>(null);
  const [detailStudentId, setDetailStudentId] = useState<string | null>(null);

  const handleExportCsv = () => {
    const header =
      entity === 'students'
        ? ['Full Name', 'Email', 'Phone', 'Skill Level', 'Enrolled Courses', 'Joined', 'Status', 'Verified']
        : ['Full Name', 'Email', 'Phone', 'Joined', 'Status'];
    const csvRows = [header.join(',')];
    rows.forEach((u) => {
      const esc = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      if (entity === 'students') {
        const titles = enrollments
          .filter((e) => e.student_id === u.id)
          .map((e) => courses.find((c) => c.id === e.course_id)?.title)
          .filter(Boolean)
          .join('; ');
        csvRows.push(
          [
            esc(`${u.first_name} ${u.last_name}`),
            esc(u.email),
            esc(u.phone_number ?? ''),
            esc(u.skill_level ?? 'Beginner'),
            esc(titles),
            esc(u.joined_at),
            esc(u.status),
            esc(u.is_verified ? 'Yes' : 'No'),
          ].join(',')
        );
      } else {
        csvRows.push(
          [
            esc(`${u.first_name} ${u.last_name}`),
            esc(u.email),
            esc(u.phone_number ?? ''),
            esc(u.joined_at),
            esc(u.status),
          ].join(',')
        );
      }
    });
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tech565-${entity}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} ${entity} to CSV.`);
  };

  const handleRefreshDirectory = async () => {
    setRefreshingDir(true);
    try {
      await refreshDirectory();
      toast.success(`Synced ${entity} from backend database.`);
    } catch {
      toast.error('Could not refresh directory from backend.');
    } finally {
      setRefreshingDir(false);
    }
  };

  useEffect(() => {
    if (USE_MOCK_API || (entity !== 'students' && entity !== 'instructors')) return;
    let active = true;
    setRefreshingDir(true);
    refreshDirectory()
      .catch(() => undefined)
      .finally(() => {
        if (active) setRefreshingDir(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity]);

  const openCourseModal = (course?: Course) => {
    if (course) {
      setEditingCourse(course);
      setCTitle(course.title);
      setCCategory(course.category);
      setCLevel(course.level);
      setCPrice(course.price);
      setCDuration(course.duration);
      setCDesc(course.short_description);
    } else {
      setEditingCourse(null);
      setCTitle('');
      setCCategory('Programming Languages');
      setCLevel('Beginner');
      setCPrice('₦55,000');
      setCDuration('8 Weeks');
      setCDesc('');
    }
    setCourseModalOpen(true);
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim()) return;
    if (editingCourse) {
      updateCourse({
        ...editingCourse,
        title: cTitle.trim(),
        category: cCategory,
        level: cLevel,
        price: cPrice.trim(),
        duration: cDuration.trim(),
        short_description: cDesc.trim() || editingCourse.short_description,
      });
      toast.success(`Updated ${cTitle}`);
    } else {
      const slug = cTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      addCourse({
        id: `course-${Date.now()}`,
        slug,
        title: cTitle.trim(),
        category: cCategory,
        level: cLevel,
        price: cPrice.trim(),
        duration: cDuration.trim(),
        short_description:
          cDesc.trim() ||
          `Practical ${cTitle} engineering program at TECH565 SPHERE SKILLS.`,
        overview:
          cDesc.trim() ||
          `Practical ${cTitle} engineering program at TECH565 SPHERE SKILLS.`,
        image_url: courses[0].image_url,
        topics: ['Core Foundations', 'Practical Labs', 'Final Assessment'],
        curriculum: courses[0].curriculum,
        instructor_name: 'Oludare Micheal',
        instructor_title: 'Lead Full-Stack Developer',
        total_lessons: 14,
      });
      toast.success(`Added course: ${cTitle}`);
    }
    setCourseModalOpen(false);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uFirst.trim() || !uEmail.trim()) return;
    if (uPassword.trim() && uPassword.trim().length < 8) {
      toast.error('Initial password must be at least 8 characters.');
      return;
    }
    setCreatingUser(true);
    try {
      const created = await provisionUserAccount({
        first_name: uFirst.trim(),
        last_name: uLast.trim() || 'User',
        email: uEmail.trim(),
        phone_number: uPhone.trim() || undefined,
        role: uRole,
        password: uPassword.trim() || undefined,
      });
      toast.success(
        `Created ${created.role} account for ${created.first_name} (${created.email})`
      );
      setUFirst('');
      setULast('');
      setUEmail('');
      setUPhone('');
      setUPassword('');
      setUserModalOpen(false);
    } catch {
      toast.error('Could not create user account. Check email uniqueness and permissions.');
    } finally {
      setCreatingUser(false);
    }
  };

  if (entity === 'courses') {
    const filtered = courses.filter(
      (c) =>
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.category.toLowerCase().includes(search.toLowerCase())
    );
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    const slice = filtered.slice((page - 1) * perPage, page * perPage);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Course Management ({courses.length})
          </h1>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search courses..."
                className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => openCourseModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
            >
              <Plus className="h-4 w-4" />
              Add Course
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
              <tr>
                <th className="px-5 py-3.5">Course Title</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Level</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {slice.map((c) => (
                <tr key={c.id} className="hover:bg-brand-light/40">
                  <td className="px-5 py-3.5 font-bold text-brand-dark">
                    {c.title}
                  </td>
                  <td className="px-5 py-3.5 text-brand-primary">{c.category}</td>
                  <td className="px-5 py-3.5">{c.level}</td>
                  <td className="px-5 py-3.5 font-semibold">{c.price}</td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => openCourseModal(c)}
                      className="rounded-lg border border-brand-border px-3 py-1 text-xs font-semibold text-brand-ink hover:border-brand-primary"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-brand-muted">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-brand-border bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-brand-border bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>

        {courseModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
            <form
              onSubmit={handleSaveCourse}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-cardHover"
            >
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <h2 className="font-display text-lg font-bold text-brand-dark">
                  {editingCourse ? `Edit ${editingCourse.title}` : 'Add New Course'}
                </h2>
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="rounded-lg p-1 text-brand-muted hover:bg-brand-light"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-brand-dark">
                    Title
                  </label>
                  <input
                    required
                    value={cTitle}
                    onChange={(e) => setCTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-brand-dark">
                      Category
                    </label>
                    <select
                      value={cCategory}
                      onChange={(e) =>
                        setCCategory(e.target.value as CourseCategory)
                      }
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      {COURSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-brand-dark">
                      Level
                    </label>
                    <select
                      value={cLevel}
                      onChange={(e) => setCLevel(e.target.value as CourseLevel)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-brand-dark">
                      Price
                    </label>
                    <input
                      value={cPrice}
                      onChange={(e) => setCPrice(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-brand-dark">
                      Duration
                    </label>
                    <input
                      value={cDuration}
                      onChange={(e) => setCDuration(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-dark">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={cDesc}
                    onChange={(e) => setCDesc(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white"
                >
                  Save Course
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (entity === 'categories') {
    return (
      <div className="space-y-5">
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          Category Management
        </h1>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {COURSE_CATEGORIES.map((cat) => (
            <div
              key={cat}
              className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <p className="font-display text-base font-bold text-brand-dark">
                {cat}
              </p>
              <p className="mt-1 text-xs text-brand-muted">
                {courses.filter((c) => c.category === cat).length} active courses
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const baseUsers = entity === 'students' ? students : instructors;
  const pendingCount = baseUsers.filter((u) => u.status === 'pending').length;
  const activeCount = baseUsers.filter((u) => u.status === 'active').length;
  const inactiveCount = baseUsers.filter((u) => u.status === 'inactive').length;

  const rows = baseUsers.filter((u) => {
    const matchesSearch =
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleConfirmRemoveUser = async () => {
    if (!removeTarget) return;
    setRemovingId(removeTarget.id);
    try {
      await removeDirectoryUser(
        removeTarget.id,
        entity === 'instructors' ? 'instructor' : 'student'
      );
      toast.success(`Removed ${removeTarget.first_name} ${removeTarget.last_name}.`);
      setRemoveTarget(null);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const apiErr = (
        err as { response?: { data?: { message?: string; detail?: string } } }
      )?.response?.data;
      if (status === 401) {
        toast.error('Your admin session expired. Please sign in again at /admin/login.');
      } else if (status === 403) {
        toast.error('You do not have administrator permission to remove this account.');
      } else {
        toast.error(
          apiErr?.detail ||
            apiErr?.message ||
            'Could not remove user. Please try again.'
        );
      }
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold capitalize text-brand-dark">
          {entity} Management ({rows.length})
        </h1>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${entity}...`}
              className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-bold text-brand-dark hover:border-brand-primary"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleRefreshDirectory}
            disabled={refreshingDir}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-bold text-brand-dark hover:border-brand-primary disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshingDir ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setURole(entity === 'instructors' ? 'instructor' : 'student');
              setUserModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
          >
            <Plus className="h-4 w-4" />
            Add {entity === 'instructors' ? 'Instructor' : 'Student'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'all', label: `All (${baseUsers.length})` },
            { key: 'pending', label: `Pending Approval (${pendingCount})` },
            { key: 'active', label: `Active (${activeCount})` },
            { key: 'inactive', label: `Inactive (${inactiveCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              statusFilter === tab.key
                ? 'bg-brand-primary text-white shadow-soft'
                : 'border border-brand-border bg-white text-brand-muted hover:border-brand-primary hover:text-brand-dark'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
            <tr>
              <th className="px-5 py-3.5">Full Name</th>
              <th className="px-5 py-3.5">Email / Phone</th>
              {entity === 'students' && (
                <th className="px-5 py-3.5">Enrolled Course(s)</th>
              )}
              <th className="px-5 py-3.5">Joined</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {rows.map((u) => {
              const userEnrollments =
                entity === 'students'
                  ? enrollments.filter((e) => e.student_id === u.id)
                  : [];
              const enrolledTitles = userEnrollments
                .map((e) => courses.find((c) => c.id === e.course_id)?.title)
                .filter((t): t is string => Boolean(t));
              return (
                <tr key={u.id} className="hover:bg-brand-light/40">
                  <td className="px-5 py-4">
                    {entity === 'students' ? (
                      <button
                        type="button"
                        onClick={() => setDetailStudentId(u.id)}
                        className="text-left font-bold text-brand-dark hover:text-brand-primary hover:underline"
                      >
                        {u.first_name} {u.last_name}
                      </button>
                    ) : (
                      <p className="font-bold text-brand-dark">
                        {u.first_name} {u.last_name}
                      </p>
                    )}
                    {entity === 'students' && (
                      <p className="mt-0.5 text-[11px] text-brand-muted">
                        {u.skill_level || 'Beginner'} • {u.is_verified ? 'Email Verified' : 'Unverified'}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-brand-muted">{u.email}</p>
                    {u.phone_number && (
                      <p className="text-[11px] text-brand-muted">{u.phone_number}</p>
                    )}
                  </td>
                  {entity === 'students' && (
                    <td className="px-5 py-4 text-xs text-brand-dark">
                      {enrolledTitles.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {enrolledTitles.map((title) => (
                            <span
                              key={title}
                              className="rounded-lg bg-brand-tint px-2 py-0.5 text-[11px] font-semibold text-brand-primary"
                            >
                              {title}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-brand-muted">No course enrolled yet</span>
                      )}
                    </td>
                  )}
                  <td className="px-5 py-4 text-xs">{u.joined_at}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                        u.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : u.status === 'pending'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {u.status === 'pending' ? 'Pending Approval' : u.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {u.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            toggleDirectoryUserStatus(
                              u.id,
                              entity === 'instructors' ? 'instructor' : 'student'
                            );
                            toast.success(
                              `Accepted ${u.first_name}! They can now log in.`
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Accept
                        </button>
                      )}
                      {entity === 'students' && !u.is_verified && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await authService.resendVerificationCode(u.email);
                              toast.success(
                                res.dev_verification_code
                                  ? `Verification code resent (dev code: ${res.dev_verification_code})`
                                  : `Verification reminder sent to ${u.email}.`
                              );
                            } catch {
                              toast.error(`Could not resend verification code to ${u.email}.`);
                            }
                          }}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
                        >
                          Resend Verify
                        </button>
                      )}
                      {entity === 'students' && (
                        <button
                          type="button"
                          onClick={() => setDetailStudentId(u.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-primary px-3 py-1 text-xs font-bold text-white hover:bg-brand-primaryHover"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          Details &amp; Setup
                        </button>
                      )}
                      {u.status !== 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            toggleDirectoryUserStatus(
                              u.id,
                              entity === 'instructors' ? 'instructor' : 'student'
                            );
                            toast.success(
                              u.status === 'active'
                                ? `Deactivated ${u.first_name}. They cannot log in.`
                                : `Activated ${u.first_name}. They can now log in.`
                            );
                          }}
                          className="rounded-lg border border-brand-border px-3 py-1 text-xs font-semibold hover:border-brand-primary"
                        >
                          {u.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={removingId === u.id}
                        onClick={() => setRemoveTarget(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {removingId === u.id ? 'Removing...' : 'Remove'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={entity === 'students' ? 6 : 5}
                  className="px-5 py-8 text-center text-sm text-brand-muted"
                >
                  {isHydrating || refreshingDir
                    ? `Loading registered ${entity}...`
                    : syncError
                    ? `Unable to load ${entity}: ${syncError}`
                    : `No ${entity} found matching the current filter.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {detailStudentId &&
        (() => {
          const activeStudent = students.find((s) => s.id === detailStudentId);
          if (!activeStudent) return null;
          return (
            <StudentOnboardingModal
              student={activeStudent}
              courses={courses}
              enrollments={enrollments}
              assignments={assignments}
              exams={exams}
              certificates={certificates}
              onClose={() => setDetailStudentId(null)}
              onRefresh={refreshDirectory}
              onToggleStatus={toggleDirectoryUserStatus}
            />
          );
        })()}

      {removeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-user-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-cardHover"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h2
                  id="remove-user-title"
                  className="font-display text-lg font-bold text-brand-dark"
                >
                  Remove {entity === 'instructors' ? 'Instructor' : 'Student'} Account
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                  Are you sure you want to permanently remove{' '}
                  <span className="font-semibold text-brand-dark">
                    {removeTarget.first_name} {removeTarget.last_name}
                  </span>{' '}
                  <span className="text-brand-dark">({removeTarget.email})</span>? They will no
                  longer be able to log in, and this action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                disabled={removingId === removeTarget.id}
                onClick={() => setRemoveTarget(null)}
                className="rounded-lg p-1 text-brand-muted hover:bg-brand-light disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={removingId === removeTarget.id}
                onClick={() => setRemoveTarget(null)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold text-brand-dark hover:bg-brand-light disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removingId === removeTarget.id}
                onClick={() => void handleConfirmRemoveUser()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {removingId === removeTarget.id ? 'Removing...' : 'Remove Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleAddUser}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-cardHover"
          >
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <h2 className="font-display text-lg font-bold capitalize text-brand-dark">
                Add {entity === 'instructors' ? 'Instructor' : 'Student'}
              </h2>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="rounded-lg p-1 text-brand-muted hover:bg-brand-light"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold">First Name</label>
                  <input
                    required
                    value={uFirst}
                    onChange={(e) => setUFirst(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Last Name</label>
                  <input
                    required
                    value={uLast}
                    onChange={(e) => setULast(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">Email Address</label>
                <input
                  required
                  type="email"
                  value={uEmail}
                  onChange={(e) => setUEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold">Phone Number</label>
                  <input
                    value={uPhone}
                    onChange={(e) => setUPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Account Role</label>
                  <select
                    value={uRole}
                    onChange={(e) =>
                      setURole(
                        e.target.value as 'student' | 'instructor' | 'admin'
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="student">Student</option>
                    <option value="instructor">Instructor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">
                  Initial Password (optional — leave blank to send reset invite)
                </label>
                <input
                  type="password"
                  value={uPassword}
                  onChange={(e) => setUPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingUser}
                className="rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {creatingUser ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AdminCmsAndSettingsPage: React.FC<{ title: string }> = ({
  title,
}) => {
  const { cmsSettings, updateCmsSettings } = usePlatform();
  const [form, setForm] = useState(cmsSettings);
  const [recentLogs, setRecentLogs] = useState<Array<Record<string, unknown>>>([]);
  const [inquiries, setInquiries] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    setForm(cmsSettings);
  }, [cmsSettings]);

  useEffect(() => {
    if (USE_MOCK_API) return;
    let active = true;
    Promise.all([
      analyticsService.getAdminDashboard().catch(() => null),
      contactService.adminList().catch(() => []),
    ]).then(([dash, contacts]) => {
      if (!active) return;
      if (dash && Array.isArray(dash.recent_audit_logs)) {
        setRecentLogs(dash.recent_audit_logs as Array<Record<string, unknown>>);
      }
      if (Array.isArray(contacts)) {
        setInquiries(contacts.slice(0, 10));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCmsSettings(form);
    toast.success(`${title} saved! Changes are live on the public website.`);
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-extrabold text-brand-dark">
        {title}
      </h1>
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-brand-border bg-white p-6 shadow-card"
      >
        <div className="flex items-center gap-2 text-brand-primary">
          <Sparkles className="h-5 w-5" />
          <h2 className="font-display text-base font-bold">
            Live {title} Console
          </h2>
        </div>
        <p className="mt-2 text-sm text-brand-muted">
          Updates here immediately reflect on the public landing page and
          contact screen, and map directly to DRF CMS serializers.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Organization Display Name
            </label>
            <input
              value={form.organizationName}
              onChange={(e) =>
                setForm((p) => ({ ...p, organizationName: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Lead Instructor / Founder Line
            </label>
            <input
              value={form.leadProfile}
              onChange={(e) =>
                setForm((p) => ({ ...p, leadProfile: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Hero Headline Part 1
            </label>
            <input
              value={form.heroTitle}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroTitle: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Hero Headline Highlight
            </label>
            <input
              value={form.heroHighlight}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroHighlight: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-brand-dark">
              Hero Supporting Text
            </label>
            <textarea
              rows={2}
              value={form.heroSubtitle}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroSubtitle: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Admissions Email
            </label>
            <input
              value={form.contactEmail}
              onChange={(e) =>
                setForm((p) => ({ ...p, contactEmail: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Support Phone
            </label>
            <input
              value={form.contactPhone}
              onChange={(e) =>
                setForm((p) => ({ ...p, contactPhone: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          className="mt-5 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-primaryHover"
        >
          Save Configuration
        </button>
      </form>

      {!USE_MOCK_API && (recentLogs.length > 0 || inquiries.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h3 className="font-display text-base font-bold text-brand-dark">
              Recent Security &amp; Admin Audit Logs
            </h3>
            <div className="mt-4 space-y-2.5 text-xs">
              {recentLogs.map((log) => (
                <div
                  key={String(log.id)}
                  className="flex items-center justify-between rounded-xl bg-brand-light p-3"
                >
                  <div>
                    <p className="font-mono font-bold text-brand-primary">
                      {String(log.action)}
                    </p>
                    <p className="text-brand-muted">
                      {String(log.actor_email)} • {String(log.target_type)}
                    </p>
                  </div>
                  <span className="text-[11px] text-brand-muted">
                    {String(log.created_at).slice(0, 16)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h3 className="font-display text-base font-bold text-brand-dark">
              Recent Admissions Inquiries ({inquiries.length})
            </h3>
            <div className="mt-4 space-y-2.5 text-xs">
              {inquiries.map((inq) => (
                <div
                  key={String(inq.id)}
                  className="rounded-xl border border-brand-border p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-brand-dark">
                      {String(inq.full_name)} ({String(inq.email)})
                    </span>
                    <span className="rounded-full bg-brand-tint px-2 py-0.5 font-semibold text-brand-primary">
                      {String(inq.status)}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-brand-dark">
                    {String(inq.subject)}
                  </p>
                  <p className="mt-0.5 text-brand-muted">{String(inq.message)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ChangePasswordCard />
    </div>
  );
};
