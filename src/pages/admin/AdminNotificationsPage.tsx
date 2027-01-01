import React, { useState } from 'react';
import { Bell, CheckCheck, Send } from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { notificationService } from '@/services/endpoints';

type AudienceType = 'student' | 'course' | 'all_students' | 'all_instructors' | 'everyone';

export const AdminNotificationsPage: React.FC = () => {
  const {
    students,
    courses,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = usePlatform();

  const [audience, setAudience] = useState<AudienceType>('all_students');
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id ?? '');
  const [notifType, setNotifType] = useState<
    'system' | 'enrollment' | 'assignment' | 'examination' | 'certificate' | 'payment'
  >('system');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [sending, setSending] = useState(false);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      const payload: Parameters<typeof notificationService.broadcast>[0] = {
        title: title.trim(),
        message: message.trim(),
        notification_type: notifType,
        send_email: sendEmail,
      };
      if (audience === 'student') {
        const sid = selectedStudentId || students[0]?.id;
        if (!sid) {
          toast.error('Select a student to notify.');
          return;
        }
        payload.recipient_id = sid;
      } else if (audience === 'course') {
        const cid = selectedCourseId || courses[0]?.id;
        if (!cid) {
          toast.error('Select a course to notify.');
          return;
        }
        payload.course_id = cid;
      } else if (audience === 'all_students') {
        payload.role = 'student';
      } else if (audience === 'all_instructors') {
        payload.role = 'instructor';
      }

      const res = await notificationService.broadcast(payload);
      toast.success(
        sendEmail
          ? `Sent notification & email to ${res.sent_count} recipient(s).`
          : `Sent in-app notification to ${res.sent_count} recipient(s).`
      );
      setTitle('');
      setMessage('');
    } catch (err: unknown) {
      const apiErr = (
        err as { response?: { data?: { message?: string; detail?: string } } }
      )?.response?.data;
      toast.error(
        apiErr?.detail ||
          apiErr?.message ||
          'Could not send notification. Check recipients and try again.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Notifications &amp; Announcements
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Send in-app notifications and emails to individual students, a whole
            course cohort, or everyone.
          </p>
        </div>
        {notifications.some((n) => !n.read) && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-bold text-brand-dark hover:border-brand-primary"
          >
            <CheckCheck className="h-4 w-4 text-brand-primary" />
            Mark All Read
          </button>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleBroadcast}
        className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card"
      >
        <div className="flex items-center gap-2 border-b border-brand-border pb-3">
          <Send className="h-4 w-4 text-brand-primary" />
          <h2 className="font-display text-base font-bold text-brand-dark">
            Send Notification / Email
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-brand-dark">Send To</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as AudienceType)}
              className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
            >
              <option value="student">One Specific Student</option>
              <option value="course">All Students in a Course</option>
              <option value="all_students">All Active Students</option>
              <option value="all_instructors">All Instructors</option>
              <option value="everyone">All Active Users</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Notification Category
            </label>
            <select
              value={notifType}
              onChange={(e) => setNotifType(e.target.value as typeof notifType)}
              className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
            >
              <option value="system">General / Announcement</option>
              <option value="enrollment">Course &amp; Curriculum</option>
              <option value="assignment">Assignment</option>
              <option value="examination">Examination</option>
              <option value="certificate">Certificate</option>
              <option value="payment">Payment</option>
            </select>
          </div>

          {audience === 'student' && (
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-brand-dark">
                Select Student
              </label>
              <select
                value={selectedStudentId || students[0]?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.first_name} {s.last_name} ({s.email}) — {s.status}
                  </option>
                ))}
              </select>
            </div>
          )}

          {audience === 'course' && (
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-brand-dark">
                Select Course
              </label>
              <select
                value={selectedCourseId || courses[0]?.id || ''}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-brand-dark">Subject / Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Week 2 Live Session & Updated Materials"
              className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-brand-dark">Message</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your announcement, schedule update, or reminder..."
              className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs font-semibold text-brand-dark">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="h-4 w-4 rounded border-brand-border text-brand-primary"
            />
            Also send via Email
          </label>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? 'Sending...' : 'Send Notification'}
          </button>
        </div>
      </form>

      {/* Inbox */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-brand-dark">
          Your Notifications ({notifications.length})
        </h2>
        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-brand-border bg-white p-8 text-center text-sm text-brand-muted">
            No notifications yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.read && markNotificationRead(n.id)}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                n.read
                  ? 'border-brand-border bg-white'
                  : 'border-brand-primary/30 bg-brand-tint/40 shadow-card'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-brand-dark">{n.title}</p>
                    <span className="text-[11px] text-brand-muted">{n.time}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-brand-muted">
                    {n.message}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
