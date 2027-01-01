import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Eye,
  GraduationCap,
  Lock,
  Mail,
  Plus,
  Search,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import { certificateService } from '@/services/endpoints';
import { CertificateRecord, FinalExam } from '@/types';
import { CertificateTemplate } from '@/components/common/CertificateTemplate';

export const AdminAssignmentManagementPage: React.FC = () => {
  const { assignments, toggleAssignmentRetry } = usePlatform();
  const [search, setSearch] = useState('');

  const filtered = assignments.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.course_title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Assignment Management ({assignments.length})
          </h1>
          <p className="text-sm text-brand-muted">
            Manage published assignments, retry policies, and AI generation.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assignments..."
              className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <Link
            to="/admin/ai-generator"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
          >
            <Sparkles className="h-4 w-4" />
            AI Generate Assignment
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
            <tr>
              <th className="px-5 py-3.5">Assignment</th>
              <th className="px-5 py-3.5">Course</th>
              <th className="px-5 py-3.5">Marks / Duration</th>
              <th className="px-5 py-3.5">Due Date</th>
              <th className="px-5 py-3.5">Retry Policy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-brand-light/40">
                <td className="px-5 py-4 font-bold text-brand-dark">
                  {a.title}
                </td>
                <td className="px-5 py-4 text-brand-primary">{a.course_title}</td>
                <td className="px-5 py-4 text-xs">
                  {a.total_marks} marks • {a.duration_minutes} mins
                </td>
                <td className="px-5 py-4 text-xs">{a.due_date}</td>
                <td className="px-5 py-4">
                  <button
                    type="button"
                    onClick={() => {
                      toggleAssignmentRetry(a.id);
                      toast.success(`Updated retry policy for ${a.title}`);
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      a.allow_retry
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {a.allow_retry ? 'Retry Allowed' : 'Single Attempt'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminExamManagementPage: React.FC = () => {
  const { exams, courses, addExam, toggleExamAvailability } = usePlatform();
  const [modalOpen, setModalOpen] = useState(false);
  const [courseId, setCourseId] = useState(courses[0]?.id ?? 'course-1');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(60);
  const [passMark, setPassMark] = useState(70);

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    const course = courses.find((c) => c.id === courseId) || courses[0];
    const newExam: FinalExam = {
      id: `exam-${Date.now()}`,
      course_id: course.id,
      course_title: course.title,
      title: title.trim() || `${course.title} Final Certification Exam`,
      eligible: true,
      available: true,
      total_questions: 15,
      duration_minutes: duration,
      total_marks: 100,
      pass_mark: passMark,
      status: 'available',
      instructions: [
        `Official ${course.title} final certification examination.`,
        `Minimum pass mark is ${passMark}%.`,
      ],
      questions: [],
    };
    addExam(newExam);
    toast.success(`Created examination: ${newExam.title}`);
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Examination Management ({exams.length})
          </h1>
          <p className="text-sm text-brand-muted">
            Configure final certification exams, pass marks, durations, and
            student unlock states.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-primaryHover"
        >
          <Plus className="h-4 w-4" />
          Create Final Exam
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {exams.map((ex) => (
          <div
            key={ex.id}
            className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-bold text-brand-primary">
                  {ex.course_title}
                </span>
                <h2 className="mt-2 font-display text-base font-bold text-brand-dark">
                  {ex.title}
                </h2>
              </div>
              <GraduationCap className="h-5 w-5 text-brand-secondary" />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-brand-light p-3 text-xs">
              <div>
                <p className="text-brand-muted">Duration</p>
                <p className="font-bold text-brand-dark">
                  {ex.duration_minutes} mins
                </p>
              </div>
              <div>
                <p className="text-brand-muted">Pass Mark</p>
                <p className="font-bold text-brand-dark">{ex.pass_mark}%</p>
              </div>
              <div>
                <p className="text-brand-muted">Status</p>
                <p className="font-bold capitalize text-brand-primary">
                  {ex.status}
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  toggleExamAvailability(ex.id);
                  toast.success(`Updated availability for ${ex.course_title}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border px-3.5 py-2 text-xs font-semibold hover:border-brand-primary"
              >
                {ex.available ? (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Lock Exam
                  </>
                ) : (
                  <>
                    <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                    Unlock for Students
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateExam}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-cardHover"
          >
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <h2 className="font-display text-lg font-bold text-brand-dark">
                Create Final Examination
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-brand-muted hover:bg-brand-light"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-semibold">Course</label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Exam Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Python Certification Final Exam"
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold">Duration (mins)</label>
                  <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value) || 45)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Pass Mark (%)</label>
                  <input
                    type="number"
                    value={passMark}
                    onChange={(e) => setPassMark(Number(e.target.value) || 70)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white"
              >
                Create Exam
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AdminCertificateRegistryPage: React.FC = () => {
  const { certificates, resendCertificateEmail } = usePlatform();
  const [query, setQuery] = useState('');
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);

  const filtered = certificates.filter(
    (c) =>
      c.certificate_number.toLowerCase().includes(query.toLowerCase()) ||
      c.student_name.toLowerCase().includes(query.toLowerCase()) ||
      c.course_name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Certificate Registry ({certificates.length})
          </h1>
          <p className="text-sm text-brand-muted">
            Audit issued credentials, verification IDs, and student email
            dispatch status.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, student, course..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
            <tr>
              <th className="px-5 py-3.5">Certificate ID</th>
              <th className="px-5 py-3.5">Student</th>
              <th className="px-5 py-3.5">Course</th>
              <th className="px-5 py-3.5">Payment</th>
              <th className="px-5 py-3.5">Email</th>
              <th className="px-5 py-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {filtered.map((cert) => (
              <tr key={cert.id} className="hover:bg-brand-light/40">
                <td className="px-5 py-4 font-mono text-xs font-bold text-brand-primary">
                  <Award className="mr-1.5 inline h-3.5 w-3.5" />
                  {cert.certificate_number}
                </td>
                <td className="px-5 py-4 font-semibold text-brand-dark">
                  {cert.student_name}
                </td>
                <td className="px-5 py-4">{cert.course_name}</td>
                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                      cert.payment_status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {cert.payment_status.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-5 py-4 text-xs capitalize">
                  {cert.email_sent_status.replace(/_/g, ' ')}
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-border px-3 py-1 text-xs font-semibold text-brand-ink hover:border-brand-primary"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      disabled={cert.payment_status !== 'approved'}
                      onClick={() => {
                        resendCertificateEmail(cert.id);
                        toast.success(
                          `Queued certificate email for ${cert.student_email}`
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-border px-3 py-1 text-xs font-semibold hover:border-brand-primary disabled:opacity-40"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Send Email
                    </button>
                    {cert.payment_status === 'approved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!USE_MOCK_API) {
                            await certificateService
                              .revokeCertificate(cert.id, 'Revoked by administrator')
                              .catch(() => undefined);
                          }
                          toast.warning(
                            `Revoked certificate ${cert.certificate_number}`
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Revoke
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {previewCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/60 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-brand-dark">
                Certificate Preview — {previewCert.certificate_number}
              </h2>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="rounded-lg p-1.5 text-brand-muted hover:bg-brand-light"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <CertificateTemplate
              studentName={previewCert.student_name}
              courseName={previewCert.course_name}
              trainingTopics={previewCert.training_topics}
              completionDate={previewCert.completion_date}
              certificateNumber={previewCert.certificate_number}
              signatory={previewCert.issuer_signatory}
              signatoryRole={previewCert.issuer_role}
            />
          </div>
        </div>
      )}
    </div>
  );
};
