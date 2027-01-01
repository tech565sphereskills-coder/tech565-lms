import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  CheckCircle2,
  Download,
  FileText,
  Mail,
  Plus,
  Save,
  Send,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { ChangePasswordCard } from '@/components/common/ChangePasswordCard';
import { useAuth } from '@/context/AuthContext';
import {
  downloadStudyResource,
  getMergedModulesForCourse,
} from '@/utils/studyDownloads';

export const StudentCurriculumPage: React.FC = () => {
  const { courses, enrollments, customModules } = usePlatform();
  const enrolledCourses = courses.filter((c) =>
    enrollments.some((e) => e.course_id === c.id)
  );
  const modules = enrolledCourses.flatMap((c) =>
    getMergedModulesForCourse(c, customModules).map((m) => ({
      ...m,
      courseTitle: c.title,
    }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          Course Curriculum Overview
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Structured modules, topics, and learning milestones across all your
          enrolled tracks.
        </p>
      </div>
      <div className="space-y-4">
        {modules.map((mod) => (
          <div
            key={mod.id}
            className="rounded-2xl border border-brand-border bg-white p-6 shadow-card"
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-secondary">
              {mod.courseTitle}
            </span>
            <h2 className="mt-0.5 font-display text-lg font-bold text-brand-dark">
              {mod.title}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {mod.lessons.map((les) => (
                <div
                  key={les.id}
                  className="flex items-start justify-between rounded-xl border border-brand-border bg-brand-light/40 p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-brand-dark">
                      {les.title}
                    </p>
                    <p className="mt-1 text-xs text-brand-muted">{les.summary}</p>
                  </div>
                  <span className="ml-3 shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-brand-primary">
                    {les.duration}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const StudentMaterialsPage: React.FC = () => {
  const { courses, enrollments, customModules } = usePlatform();
  const enrolledCourses = courses.filter((c) =>
    enrollments.some((e) => e.course_id === c.id)
  );
  const resources = enrolledCourses.flatMap((c) =>
    getMergedModulesForCourse(c, customModules).flatMap((m) =>
      m.lessons.flatMap((l) =>
        l.resources.map((r) => ({
          ...r,
          courseTitle: c.title,
          lessonName: l.title,
          lessonSummary: l.summary,
          lessonTitle: `${c.title} — ${l.title}`,
        }))
      )
    )
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          Learning Materials Library
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Download PDF guides, slide decks, and starter source code packs.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {resources.map((res) => (
          <div
            key={res.id}
            className="flex items-center justify-between rounded-2xl border border-brand-border bg-white p-5 shadow-card"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-brand-dark">{res.title}</p>
                <p className="text-xs text-brand-muted">
                  {res.lessonTitle} • {res.file_type} ({res.size})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const file = downloadStudyResource(
                  res,
                  res.courseTitle,
                  res.lessonName,
                  res.lessonSummary
                );
                toast.success(`Downloaded ${file}`);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-primaryHover"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const StudentProgressPage: React.FC = () => {
  const { enrollments, courses } = usePlatform();
  const chartData = enrollments.map((e) => ({
    name: courses.find((c) => c.id === e.course_id)?.title ?? e.course_id,
    progress: e.progress_percentage,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          My Learning Progress
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Visual breakdown of completion rates across all enrolled courses.
        </p>
      </div>
      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
        {chartData.length === 0 ? (
          <div className="py-16 text-center text-sm text-brand-muted">
            0% overall progress yet. Start your first lesson to see module analytics.
          </div>
        ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6F5FC" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="progress" name="Completion %" fill="#0056A6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        )}
      </div>
    </div>
  );
};

export const StudentNotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    usePlatform();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Notifications
          </h1>
          <p className="text-sm text-brand-muted">
            Academic alerts, assignment reminders, and certificate updates.
          </p>
        </div>
        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-semibold text-brand-primary hover:border-brand-primary"
        >
          Mark all as read
        </button>
      </div>
      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-brand-border bg-white p-10 text-center text-sm text-brand-muted">
            You have 0 notifications right now.
          </div>
        ) : (
          notifications.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => markNotificationRead(n.id)}
            className={`flex w-full items-start gap-4 rounded-2xl border p-5 text-left shadow-card transition ${
              n.read
                ? 'border-brand-border bg-white'
                : 'border-brand-secondary/40 bg-brand-light hover:border-brand-primary'
            }`}
          >
            <Bell className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" />
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-sm font-bold text-brand-dark">
                  {n.title}
                </p>
                <span className="text-xs text-brand-muted">{n.time}</span>
              </div>
              <p className="mt-1 text-sm text-brand-muted">{n.message}</p>
            </div>
          </button>
          ))
        )}
      </div>
    </div>
  );
};

export const StudentMessagesPage: React.FC = () => {
  const { messages, markMessageRead, sendMessageReply, composeMessage } =
    usePlatform();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState(messages[0]?.id);
  const [replyText, setReplyText] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);
  const [recipient, setRecipient] = useState('Oludare Micheal (Lead Instructor)');
  const [subject, setSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  const active = messages.find((m) => m.id === selectedId) || messages[0];
  const senderLabel = user
    ? `${user.first_name} ${user.last_name}`
    : 'TECH565 Student';

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !replyText.trim()) return;
    sendMessageReply(active.id, replyText, senderLabel);
    setReplyText('');
    toast.success('Reply sent!');
  };

  const handleComposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !composeBody.trim()) return;
    composeMessage(
      recipient,
      subject,
      composeBody,
      senderLabel,
      user?.role ?? 'student'
    );
    toast.success(`Message sent to ${recipient}`);
    setSubject('');
    setComposeBody('');
    setComposeOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Messages
          </h1>
          <p className="text-sm text-brand-muted">
            Communicate directly with your course instructors and academic support.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-primaryHover"
        >
          <Plus className="h-4 w-4" />
          New Message
        </button>
      </div>

      {messages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-border bg-white p-10 text-center text-sm text-brand-muted shadow-card">
          0 messages yet. Start a conversation with your assigned instructor anytime.
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-5">
          {messages.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelectedId(m.id);
                markMessageRead(m.id);
              }}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                active?.id === m.id
                  ? 'border-brand-primary bg-brand-light'
                  : 'border-brand-border bg-white hover:border-brand-secondary'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-brand-primary">
                  {m.sender_name}
                </span>
                <span className="text-[11px] text-brand-muted">{m.timestamp}</span>
              </div>
              <p className="mt-1 text-sm font-bold text-brand-dark">{m.subject}</p>
              <p className="mt-1 line-clamp-1 text-xs text-brand-muted">{m.preview}</p>
            </button>
          ))}
        </div>

        {active && (
          <div className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-6 shadow-card lg:col-span-7">
            <div>
              <div className="flex items-center gap-3 border-b border-brand-border pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-brand-dark">
                    {active.subject}
                  </h2>
                  <p className="text-xs text-brand-muted">
                    From {active.sender_name} ({active.sender_role}) • {active.timestamp}
                  </p>
                </div>
              </div>
              <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-brand-ink">
                {active.body}
              </p>
            </div>

            <form
              onSubmit={handleSendReply}
              className="mt-6 border-t border-brand-border pt-4"
            >
              <label className="block text-xs font-semibold text-brand-dark">
                Reply to Thread
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your reply..."
                  className="flex-1 rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-primaryHover"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Reply
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
      )}

      {composeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleComposeSubmit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-cardHover"
          >
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <h2 className="font-display text-lg font-bold text-brand-dark">
                Compose Message
              </h2>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="rounded-lg p-1 text-brand-muted hover:bg-brand-light"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-brand-dark">Recipient</label>
                <select
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="Oludare Micheal (Lead Instructor)">
                    Oludare Micheal (Lead Instructor)
                  </option>
                  <option value="TECH565 Admissions & Tuition Support">
                    TECH565 Admissions & Tuition Support
                  </option>
                  <option value="Certificate Verification Desk">
                    Certificate Verification Desk
                  </option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-brand-dark">Subject</label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Question about Module 2 lab"
                  className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-brand-dark">Message</label>
                <textarea
                  required
                  rows={4}
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  placeholder="Write your question or update..."
                  className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                Send Message
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const StudentProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [firstName, setFirstName] = useState(user?.first_name ?? '');
  const [lastName, setLastName] = useState(user?.last_name ?? '');
  const [phone, setPhone] = useState(user?.phone_number ?? '');
  const [learningPref, setLearningPref] = useState<
    'Self-Paced' | 'One-on-One Mentorship' | 'Hybrid Cohort'
  >(user?.learning_preference ?? 'One-on-One Mentorship');
  const [skillLevel, setSkillLevel] = useState<
    'Beginner' | 'Intermediate' | 'Advanced'
  >(user?.skill_level ?? 'Beginner');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      first_name: firstName,
      last_name: lastName,
      phone_number: phone,
      learning_preference: learningPref,
      skill_level: skillLevel,
    });
    toast.success('Profile updated!');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-brand-dark">
        My Profile
      </h1>
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card"
      >
        <div className="flex items-center gap-4 border-b border-brand-border pb-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-primary text-lg font-bold text-white">
            {firstName[0]}
            {lastName[0]}
          </div>
          <div>
            <p className="font-display text-lg font-bold text-brand-dark">
              {firstName} {lastName}
            </p>
            <p className="text-xs text-brand-muted">{user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-brand-dark">First Name</label>
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-brand-dark">Last Name</label>
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-brand-dark">Phone Number</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Course Level
            </label>
            <select
              value={skillLevel}
              onChange={(e) =>
                setSkillLevel(
                  e.target.value as 'Beginner' | 'Intermediate' | 'Advanced'
                )
              }
              className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-brand-dark">
              Learning Preference
            </label>
            <select
              value={learningPref}
              onChange={(e) =>
                setLearningPref(
                  e.target.value as
                    | 'Self-Paced'
                    | 'One-on-One Mentorship'
                    | 'Hybrid Cohort'
                )
              }
              className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="One-on-One Mentorship">
                One-on-One Mentorship
              </option>
              <option value="Hybrid Cohort">Hybrid Cohort</option>
              <option value="Self-Paced">Self-Paced</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-primaryHover"
        >
          <Save className="h-4 w-4" />
          Save Changes
        </button>
      </form>
    </div>
  );
};

export const StudentSettingsPage: React.FC = () => {
  const { resetDemoData, userPreferences, updateUserPreferences } =
    usePlatform();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-brand-dark">
        Portal Settings
      </h1>
      <div className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
        <label className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-brand-dark">
              Assignment & Exam Email Alerts
            </p>
            <p className="text-xs text-brand-muted">
              Receive due-date reminders and graded feedback notifications.
            </p>
          </div>
          <input
            type="checkbox"
            checked={userPreferences.emailAlerts}
            onChange={(e) =>
              updateUserPreferences({ emailAlerts: e.target.checked })
            }
            className="h-4 w-4 accent-brand-primary"
          />
        </label>
        <label className="flex items-center justify-between border-t border-brand-border pt-4">
          <div>
            <p className="text-sm font-bold text-brand-dark">
              Assessment Editor Autosave
            </p>
            <p className="text-xs text-brand-muted">
              Continuously preserve coding and theory answers during timed tests.
            </p>
          </div>
          <input
            type="checkbox"
            checked={userPreferences.autosave}
            onChange={(e) =>
              updateUserPreferences({ autosave: e.target.checked })
            }
            className="h-4 w-4 accent-brand-primary"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-border pt-4">
          <button
            type="button"
            onClick={() => toast.success('Preferences saved!')}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-primaryHover"
          >
            <CheckCircle2 className="h-4 w-4" />
            Save Preferences
          </button>
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              toast.info('Local workspace data reset to defaults.');
            }}
            className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold text-brand-muted hover:border-rose-300 hover:text-rose-600"
          >
            Reset Local Workspace Data
          </button>
        </div>
      </div>

      <ChangePasswordCard />
    </div>
  );
};
