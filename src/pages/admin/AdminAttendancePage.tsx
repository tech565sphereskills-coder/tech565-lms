import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Plus,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import { AttendanceItem, attendanceService } from '@/services/endpoints';

const STATUS_BADGE: Record<AttendanceItem['status'], string> = {
  scheduled: 'bg-slate-100 text-slate-700',
  present: 'bg-emerald-50 text-emerald-700',
  absent: 'bg-rose-50 text-rose-700',
  excused: 'bg-sky-50 text-sky-700',
  makeup_unlocked: 'bg-purple-50 text-purple-700',
};

export const AdminAttendancePage: React.FC = () => {
  const { enrollments, courses, students } = usePlatform();
  const [records, setRecords] = useState<AttendanceItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Schedule Session Form
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState('');
  const [sessionDate, setSessionDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [sessionTitle, setSessionTitle] = useState('');
  const [creating, setCreating] = useState(false);

  // Timetable Form
  const [ttStart, setTtStart] = useState('');
  const [ttEnd, setTtEnd] = useState('');
  const [ttNotes, setTtNotes] = useState('');
  const [savingTt, setSavingTt] = useState(false);

  // Bulk Recurring Schedule Generator
  const [bulkStart, setBulkStart] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [bulkWeeks, setBulkWeeks] = useState<8 | 12>(8);
  const [bulkDays, setBulkDays] = useState<number[]>([1, 3, 5]); // Mon, Wed, Fri
  const [generatingBulk, setGeneratingBulk] = useState(false);

  const toggleBulkDay = (day: number) => {
    setBulkDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const handleGenerateRecurringSchedule = async () => {
    if (!selectedEnrollmentId) {
      toast.error('Select a student enrollment first.');
      return;
    }
    if (!bulkStart || bulkDays.length === 0) {
      toast.error('Pick a start date and at least one class day.');
      return;
    }
    setGeneratingBulk(true);
    try {
      const start = new Date(`${bulkStart}T00:00:00`);
      const end = new Date(start);
      end.setDate(start.getDate() + bulkWeeks * 7 - 1);
      const endIso = end.toISOString().split('T')[0];

      await attendanceService.updateTimetable(selectedEnrollmentId, {
        timetable_start_date: bulkStart,
        timetable_end_date: endIso,
        timetable_notes: `${bulkWeeks} Weeks (${bulkWeeks === 8 ? '2 Months' : '3 Months'}) recurring timetable`,
      });

      const created: AttendanceItem[] = [];
      let sessionIndex = 1;
      for (let offset = 0; offset < bulkWeeks * 7; offset += 1) {
        const current = new Date(start);
        current.setDate(start.getDate() + offset);
        if (!bulkDays.includes(current.getDay())) continue;
        const weekNum = Math.floor(offset / 7) + 1;
        const iso = current.toISOString().split('T')[0];
        const rec = await attendanceService.createSession({
          enrollment: selectedEnrollmentId,
          session_date: iso,
          session_title: `Week ${weekNum} — Session ${sessionIndex}`,
          status: 'scheduled',
        });
        created.push(rec);
        sessionIndex += 1;
      }

      setRecords((prev) => [...created, ...prev]);
      toast.success(
        `Generated ${created.length} class sessions across ${bulkWeeks} weeks (${bulkStart} to ${endIso}).`
      );
    } catch {
      toast.error('Could not generate recurring timetable.');
    } finally {
      setGeneratingBulk(false);
    }
  };

  useEffect(() => {
    if (!selectedEnrollmentId && enrollments.length > 0) {
      setSelectedEnrollmentId(enrollments[0].id);
    }
  }, [enrollments, selectedEnrollmentId]);

  const loadRecords = async () => {
    if (USE_MOCK_API) return;
    setLoading(true);
    try {
      const data = await attendanceService.list();
      setRecords(data);
    } catch {
      toast.error('Could not load attendance records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRecords();
  }, []);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnrollmentId || !sessionDate || !sessionTitle.trim()) {
      toast.error('Select an enrollment, date, and session title.');
      return;
    }
    setCreating(true);
    try {
      const created = await attendanceService.createSession({
        enrollment: selectedEnrollmentId,
        session_date: sessionDate,
        session_title: sessionTitle.trim(),
        status: 'scheduled',
      });
      setRecords((prev) => [created, ...prev]);
      setSessionTitle('');
      toast.success('Scheduled class session added.');
    } catch {
      toast.error('Failed to add class session.');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveTimetable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnrollmentId) {
      toast.error('Select a student enrollment first.');
      return;
    }
    setSavingTt(true);
    try {
      await attendanceService.updateTimetable(selectedEnrollmentId, {
        timetable_start_date: ttStart || null,
        timetable_end_date: ttEnd || null,
        timetable_notes: ttNotes.trim(),
      });
      toast.success('Course timetable dates saved.');
    } catch {
      toast.error('Could not save timetable dates.');
    } finally {
      setSavingTt(false);
    }
  };

  const handleStatusChange = async (
    record: AttendanceItem,
    nextStatus: AttendanceItem['status']
  ) => {
    try {
      const updated = await attendanceService.updateRecord(record.id, {
        status: nextStatus,
      });
      setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (nextStatus === 'absent') {
        toast.info(
          'Marked Absent — a 25% missed-class fee record has been generated automatically.'
        );
      } else {
        toast.success(`Updated status to ${nextStatus.replace(/_/g, ' ')}.`);
      }
    } catch {
      toast.error('Could not update attendance status.');
    }
  };

  const handleExcuseDecision = async (
    record: AttendanceItem,
    decision: 'approve' | 'reject'
  ) => {
    try {
      const updated = await attendanceService.reviewExcuse(record.id, decision);
      setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      toast.success(
        decision === 'approve'
          ? 'Excuse approved — session marked Excused with no 25% fee.'
          : 'Excuse rejected — marked Absent and 25% fee generated.'
      );
    } catch {
      toast.error('Could not review excuse request.');
    }
  };

  const pendingExcuses = records.filter((r) => r.excuse_status === 'pending').length;
  const feeFlagged = records.filter((r) => r.fee_required).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Attendance, Timetable &amp; 25% Fee Control
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Set 2- or 3-month training windows, mark class attendance, review
            excuse requests, and auto-generate 25% missed-class fees.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadRecords()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-bold text-brand-dark hover:border-brand-primary disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <p className="text-xs font-semibold text-brand-muted">Total Sessions</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-brand-dark">
            {records.length}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-card">
          <p className="text-xs font-semibold text-amber-800">
            Pending Excuse Requests
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-amber-900">
            {pendingExcuses}
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 shadow-card">
          <p className="text-xs font-semibold text-rose-800">
            25% Fee Flagged Absences
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-rose-900">
            {feeFlagged}
          </p>
        </div>
      </div>

      {/* Timetable & Add Session Forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveTimetable}
          className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
        >
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
            <CalendarClock className="h-4 w-4 text-brand-primary" />
            Set Student Course Timetable Window
          </h2>
          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Enrollment (Student — Course)
              </label>
              <select
                value={selectedEnrollmentId}
                onChange={(e) => setSelectedEnrollmentId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-border bg-brand-light/30 px-3 py-2 text-sm"
              >
                {enrollments.length === 0 && (
                  <option value="">No enrollments available</option>
                )}
                {enrollments.map((enr) => {
                  const stu = students.find((s) => s.id === enr.student_id);
                  const crs = courses.find((c) => c.id === enr.course_id);
                  return (
                    <option key={enr.id} value={enr.id}>
                      {stu ? `${stu.first_name} ${stu.last_name}` : enr.student_id} —{' '}
                      {crs ? crs.title : enr.course_id}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-brand-dark">
                  Start Date
                </label>
                <input
                  type="date"
                  value={ttStart}
                  onChange={(e) => setTtStart(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-dark">
                  End Date
                </label>
                <input
                  type="date"
                  value={ttEnd}
                  onChange={(e) => setTtEnd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Schedule Notes (e.g. Mon / Wed / Fri, 4:00 PM)
              </label>
              <input
                type="text"
                value={ttNotes}
                onChange={(e) => setTtNotes(e.target.value)}
                placeholder="e.g. Mon / Wed / Fri • 4:00 PM – 6:00 PM (2 Months)"
                className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingTt || !selectedEnrollmentId}
              className="rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
            >
              {savingTt ? 'Saving...' : 'Save Timetable Window'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleCreateSession}
          className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
        >
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
            <Plus className="h-4 w-4 text-brand-primary" />
            Add Scheduled Class Session
          </h2>
          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Session Date
              </label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Session Title
              </label>
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="e.g. Week 2 — React State & Props Lab"
                className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={creating || !selectedEnrollmentId}
              className="rounded-xl bg-brand-dark px-4 py-2 text-xs font-bold text-white hover:bg-brand-primary disabled:opacity-60"
            >
              {creating ? 'Scheduling...' : 'Add Class Session'}
            </button>
          </div>
        </form>
      </div>

      {/* One-Click Recurring Timetable Generator */}
      <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
              <CalendarClock className="h-4 w-4 text-brand-primary" />
              One-Click Recurring Timetable Generator (2 or 3 Months)
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Automatically save the enrollment window and generate every scheduled session for the selected student.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-semibold text-brand-dark">
              Start Date
            </label>
            <input
              type="date"
              value={bulkStart}
              onChange={(e) => setBulkStart(e.target.value)}
              className="mt-1 rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-dark">
              Program Window
            </label>
            <select
              value={bulkWeeks}
              onChange={(e) => setBulkWeeks(Number(e.target.value) as 8 | 12)}
              className="mt-1 rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
            >
              <option value={8}>8 Weeks (2 Months)</option>
              <option value={12}>12 Weeks (3 Months)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-dark">
              Class Days
            </label>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {[
                { label: 'Mon', day: 1 },
                { label: 'Tue', day: 2 },
                { label: 'Wed', day: 3 },
                { label: 'Thu', day: 4 },
                { label: 'Fri', day: 5 },
                { label: 'Sat', day: 6 },
              ].map((d) => (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => toggleBulkDay(d.day)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                    bulkDays.includes(d.day)
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-brand-border bg-white text-brand-muted hover:border-brand-primary'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            disabled={generatingBulk || !selectedEnrollmentId}
            onClick={() => void handleGenerateRecurringSchedule()}
            className="rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
          >
            {generatingBulk
              ? 'Generating Sessions...'
              : `Generate ${bulkWeeks}-Week Schedule`}
          </button>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
            <tr>
              <th className="px-5 py-3.5">Student / Course</th>
              <th className="px-5 py-3.5">Session</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">25% Fee</th>
              <th className="px-5 py-3.5">Excuse Request</th>
              <th className="px-5 py-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {records.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-sm text-brand-muted">
                  No class attendance records yet. Schedule a session above to begin tracking.
                </td>
              </tr>
            )}
            {records.map((rec) => (
              <tr key={rec.id} className="hover:bg-brand-light/40">
                <td className="px-5 py-4">
                  <p className="font-bold text-brand-dark">{rec.student_name}</p>
                  <p className="text-xs text-brand-primary">{rec.course_title}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-brand-dark">{rec.session_title}</p>
                  <p className="text-xs text-brand-muted">{rec.session_date}</p>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${STATUS_BADGE[rec.status]}`}
                  >
                    {rec.status.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-5 py-4 text-xs">
                  {rec.fee_required ? (
                    <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {rec.payment_amount ? `₦${Number(rec.payment_amount).toLocaleString()}` : '25% Due'}{' '}
                      ({rec.payment_status || 'pending'})
                    </span>
                  ) : rec.payment_status === 'approved' ? (
                    <span className="font-bold text-emerald-700">Paid &amp; Verified</span>
                  ) : (
                    <span className="text-brand-muted">—</span>
                  )}
                </td>
                <td className="px-5 py-4 text-xs">
                  {rec.excuse_status === 'pending' ? (
                    <div className="space-y-1.5">
                      <p className="max-w-xs text-brand-dark">{rec.excuse_reason}</p>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleExcuseDecision(rec, 'approve')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleExcuseDecision(rec, 'reject')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          <XCircle className="h-3 w-3" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ) : (
                    <span className="capitalize text-brand-muted">
                      {rec.excuse_status === 'none' ? '—' : rec.excuse_status}
                    </span>
                  )}
                </td>
                <td className="px-5 py-4">
                  <select
                    value={rec.status}
                    onChange={(e) =>
                      void handleStatusChange(
                        rec,
                        e.target.value as AttendanceItem['status']
                      )
                    }
                    className="rounded-lg border border-brand-border bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="present">Present</option>
                    <option value="absent">Absent (+25% Fee)</option>
                    <option value="excused">Excused</option>
                    <option value="makeup_unlocked">Make-up Unlocked</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
