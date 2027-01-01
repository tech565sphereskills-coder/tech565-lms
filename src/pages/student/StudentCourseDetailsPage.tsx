import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  FolderDown,
  PlayCircle,
  Upload,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import {
  AttendanceItem,
  attendanceService,
  courseService,
  paymentService,
} from '@/services/endpoints';
import { CourseModule } from '@/types';
import { AttendancePolicyCard } from '@/components/common/AttendancePolicyCard';
import {
  downloadStudyResource,
  getMergedModulesForCourse,
} from '@/utils/studyDownloads';

export const StudentCourseDetailsPage: React.FC = () => {
  const { courseId } = useParams();
  const { courses, assignments, enrollments, customModules } = usePlatform();

  const course =
    courses.find((c) => c.id === courseId) || courses[0];
  const [liveModules, setLiveModules] = useState<CourseModule[] | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceItem[]>([]);
  const [excuseDrafts, setExcuseDrafts] = useState<Record<string, string>>({});
  const [openExcuseId, setOpenExcuseId] = useState<string | null>(null);

  useEffect(() => {
    if (USE_MOCK_API || !course?.id) return;
    let active = true;
    courseService
      .getCourseCurriculum(course.id)
      .then((mods) => {
        if (active && mods.length > 0) setLiveModules(mods);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [course?.id]);

  const modules =
    liveModules && liveModules.length > 0
      ? liveModules
      : getMergedModulesForCourse(course, customModules);
  const enrollment = enrollments.find((e) => e.course_id === course.id);

  useEffect(() => {
    if (USE_MOCK_API || !enrollment?.id) return;
    let active = true;
    attendanceService
      .list(enrollment.id)
      .then((rows) => {
        if (active) setAttendanceRecords(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [enrollment?.id]);

  const handleSubmitExcuse = async (recId: string) => {
    const reason = (excuseDrafts[recId] ?? '').trim();
    if (reason.length < 5) {
      toast.error('Please enter a brief explanation for your absence.');
      return;
    }
    try {
      const updated = await attendanceService.submitExcuse(recId, reason);
      setAttendanceRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setOpenExcuseId(null);
      setExcuseDrafts((prev) => ({ ...prev, [recId]: '' }));
      toast.success('Excuse request sent to your instructor for review.');
    } catch {
      toast.error('Could not submit excuse request.');
    }
  };

  const handleUploadFeeReceipt = async (rec: AttendanceItem, file: File) => {
    if (!rec.makeup_fee_payment) {
      toast.error('No payment reference attached to this session yet.');
      return;
    }
    try {
      await paymentService.uploadReceiptForPayment(rec.makeup_fee_payment, file);
      setAttendanceRecords((prev) =>
        prev.map((r) =>
          r.id === rec.id ? { ...r, payment_status: 'under_review' } : r
        )
      );
      toast.success('25% fee receipt uploaded for Admin verification.');
    } catch {
      toast.error('Could not upload receipt. Please try again.');
    }
  };
  const relatedAssignments = assignments.filter(
    (a) => a.course_id === course.id || course.id === 'course-1'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-primary">
              {course.category} • {course.level}
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">
              {course.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-brand-muted">
              {course.overview}
            </p>
          </div>
          <Link
            to={`/student/lessons?course=${course.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-sm font-semibold text-white hover:bg-brand-primaryHover"
          >
            <PlayCircle className="h-4 w-4" />
            Open Lesson Interface
          </Link>
        </div>

        {/* Instructor & Progress Bar */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-brand-border pt-5 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-brand-muted">Assigned Instructor</p>
              <p className="text-sm font-bold text-brand-dark">
                {course.instructor_name}
              </p>
              <p className="text-[11px] text-brand-muted">
                {course.instructor_title}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs text-brand-muted">Duration</p>
            <p className="mt-1 text-sm font-bold text-brand-dark">
              {course.duration}
            </p>
          </div>

          <div>
            <p className="text-xs text-brand-muted">Your Progress</p>
            <p className="mt-1 text-sm font-bold text-brand-primary">
              {enrollment?.progress_percentage ?? 0}% Completed
            </p>
          </div>
        </div>
      </div>

      {/* Curriculum Modules */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <h2 className="font-display text-xl font-bold text-brand-dark">
            Course Curriculum & Modules
          </h2>
          {modules.map((mod) => (
            <div
              key={mod.id}
              className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <h3 className="font-display text-base font-bold text-brand-dark">
                {mod.title}
              </h3>
              <div className="mt-3 space-y-2.5">
                {mod.lessons.map((les) => (
                  <Link
                    key={les.id}
                    to={`/student/lessons?course=${course.id}&lesson=${les.id}`}
                    className="flex items-center justify-between rounded-xl border border-brand-border bg-brand-light/40 p-3.5 transition hover:border-brand-primary hover:bg-white"
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen className="h-4 w-4 text-brand-secondary" />
                      <div>
                        <p className="text-sm font-semibold text-brand-dark">
                          {les.title}
                        </p>
                        <p className="text-xs text-brand-muted">
                          {les.duration} • {les.resources.length} resource(s)
                        </p>
                      </div>
                    </div>
                    {les.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <span className="text-xs font-semibold text-brand-primary">
                        Start →
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Materials & Assignments */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
              <FolderDown className="h-4 w-4 text-brand-secondary" />
              Learning Materials
            </h3>
            <div className="mt-3 space-y-2.5">
              {modules.flatMap((m) => m.lessons)
                .flatMap((l) => l.resources)
                .slice(0, 4)
                .map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => {
                      const file = downloadStudyResource(res, course.title);
                      toast.success(`Downloaded ${file}`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-brand-border p-3 text-left text-xs transition hover:border-brand-primary"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-brand-primary" />
                      <div>
                        <p className="font-semibold text-brand-dark">
                          {res.title}
                        </p>
                        <p className="text-brand-muted">
                          {res.file_type} • {res.size}
                        </p>
                      </div>
                    </div>
                    <Download className="h-4 w-4 text-brand-secondary" />
                  </button>
                ))}
            </div>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
              <ClipboardCheck className="h-4 w-4 text-brand-secondary" />
              Module Assignments
            </h3>
            <div className="mt-3 space-y-2.5">
              {relatedAssignments.slice(0, 3).map((asg) => (
                <Link
                  key={asg.id}
                  to={`/student/assignments/${asg.id}/instructions`}
                  className="block rounded-xl border border-brand-border p-3.5 transition hover:border-brand-primary"
                >
                  <p className="text-sm font-semibold text-brand-dark">
                    {asg.title}
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">
                    {asg.total_marks} Marks • {asg.duration_minutes} mins
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <AttendancePolicyCard
            duration={course.duration}
            price={course.price}
            variant="compact"
          />

          {!USE_MOCK_API && attendanceRecords.length > 0 && (
            <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
                <CalendarClock className="h-4 w-4 text-brand-primary" />
                My Class Attendance
              </h3>
              <div className="mt-3 space-y-2.5">
                {attendanceRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-brand-border bg-brand-light/40 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-brand-dark">{rec.session_title}</p>
                        <p className="text-[11px] text-brand-muted">{rec.session_date}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                          rec.status === 'present'
                            ? 'bg-emerald-50 text-emerald-700'
                            : rec.status === 'absent'
                            ? 'bg-rose-50 text-rose-700'
                            : rec.status === 'excused'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {rec.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {rec.status === 'absent' && rec.fee_required && (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950">
                        <p className="flex items-center gap-1 font-bold">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                          25% Make-up Fee:{' '}
                          {rec.payment_amount
                            ? `₦${Number(rec.payment_amount).toLocaleString()}`
                            : 'Required'}
                        </p>
                        <p className="mt-0.5 text-amber-900">
                          Status: {rec.payment_status || 'pending'} • Moniepoint 8103273004
                        </p>
                        {rec.payment_status !== 'under_review' &&
                          rec.payment_status !== 'approved' && (
                            <label className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-brand-primary px-2.5 py-1 text-[11px] font-bold text-white">
                              <Upload className="h-3 w-3" />
                              Upload Receipt
                              <input
                                type="file"
                                accept="image/*,.pdf"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) void handleUploadFeeReceipt(rec, file);
                                }}
                              />
                            </label>
                          )}
                      </div>
                    )}

                    {(rec.status === 'absent' || rec.status === 'scheduled') &&
                      rec.excuse_status === 'none' && (
                        <div className="mt-2">
                          {openExcuseId === rec.id ? (
                            <div className="space-y-1.5">
                              <textarea
                                rows={2}
                                value={excuseDrafts[rec.id] ?? ''}
                                onChange={(e) =>
                                  setExcuseDrafts((prev) => ({
                                    ...prev,
                                    [rec.id]: e.target.value,
                                  }))
                                }
                                placeholder="Explain your reason for absence..."
                                className="w-full rounded-lg border border-brand-border bg-white p-2 text-xs"
                              />
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleSubmitExcuse(rec.id)}
                                  className="rounded-lg bg-brand-primary px-2.5 py-1 text-[11px] font-bold text-white"
                                >
                                  Submit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOpenExcuseId(null)}
                                  className="rounded-lg border border-brand-border bg-white px-2.5 py-1 text-[11px] font-semibold"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setOpenExcuseId(rec.id)}
                              className="text-[11px] font-bold text-brand-primary hover:underline"
                            >
                              Submit Excuse Request
                            </button>
                          )}
                        </div>
                      )}

                    {rec.excuse_status !== 'none' && (
                      <p className="mt-1.5 text-[11px] capitalize text-brand-muted">
                        Excuse: <strong>{rec.excuse_status}</strong>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
