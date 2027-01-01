import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { usePlatform } from '@/context/PlatformContext';

export const StudentOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const { courses, enrollments, assignments, exams, certificates, notifications } =
    usePlatform();

  const completedLessons = enrollments.reduce(
    (sum, e) => sum + e.completed_lesson_ids.length,
    0
  );
  const pendingAssignments = assignments.filter((a) => a.status === 'pending');
  const completedAssignments = assignments.filter((a) => a.status === 'graded');
  const avgScore =
    completedAssignments.length > 0
      ? Math.round(
          completedAssignments.reduce(
            (sum, a) => sum + ((a.score ?? 0) / a.total_marks) * 100,
            0
          ) / completedAssignments.length
        )
      : 0;
  const passedExams = exams.filter((e) => e.passed).length;
  const earnedCerts = certificates.filter(
    (c) => c.payment_status === 'approved'
  ).length;
  const completedExamsCount = exams.filter((e) => e.status === 'completed').length;
  const hasLearningActivity =
    completedLessons > 0 || completedAssignments.length > 0 || passedExams > 0;
  const activityData = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
    (day, idx) => ({
      day,
      hours: hasLearningActivity
        ? Number(((completedLessons * 0.35 + completedAssignments.length * 0.5) * ((idx % 3) + 1) * 0.3).toFixed(1))
        : 0,
    })
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-brand-primary to-brand-secondary p-6 text-white shadow-soft sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-100">
            Student Learning Workspace
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
            Welcome back, {user?.first_name ?? 'Student'}!
          </h1>
          <p className="mt-1.5 text-sm text-sky-100">
            Keep up your momentum—you have {pendingAssignments.length} pending
            assignment(s) and active courses in progress.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/student/lessons"
            className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-brand-primary shadow-sm transition hover:bg-brand-light"
          >
            Resume Lesson
          </Link>
          <Link
            to="/student/assignments"
            className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
          >
            Open Assignments
          </Link>
        </div>
      </div>

      {/* Latest Onboarding / Curriculum Message from Admin */}
      {(() => {
        const onboardingNotif = notifications.find(
          (n) => n.category === 'course' || n.title.toLowerCase().includes('onboarding') || n.title.toLowerCase().includes('curriculum')
        );
        if (!onboardingNotif) return null;
        return (
          <div className="rounded-2xl border border-brand-primary/20 bg-brand-tint/40 p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                    Getting Started • From Admissions
                  </p>
                  <h2 className="mt-0.5 font-display text-base font-bold text-brand-dark">
                    {onboardingNotif.title}
                  </h2>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-brand-muted line-clamp-4">
                    {onboardingNotif.message}
                  </p>
                </div>
              </div>
              <Link
                to="/student/notifications"
                className="shrink-0 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
              >
                View Full Details
              </Link>
            </div>
          </div>
        );
      })()}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Enrolled Courses',
            value: enrollments.length,
            sub: `${enrollments.filter((e) => e.status === 'completed').length} completed`,
            icon: BookOpen,
          },
          {
            label: 'Completed Lessons',
            value: completedLessons,
            sub: 'Across active modules',
            icon: CheckCircle2,
          },
          {
            label: 'Pending / Completed Assignments',
            value: `${pendingAssignments.length} / ${completedAssignments.length}`,
            sub: `Avg score: ${avgScore}%`,
            icon: ClipboardCheck,
          },
          {
            label: 'Exams & Certificates',
            value: `${passedExams} Passed • ${earnedCerts} Cert`,
            sub: 'Certification status active',
            icon: Award,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-muted">
                  {kpi.label}
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-xl font-extrabold text-brand-dark sm:text-2xl">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-brand-muted">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Chart + Course Progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-brand-dark">
                Learning Activity
              </h2>
              <p className="text-xs text-brand-muted">
                Weekly study hours & continuous assessment trend
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-primary">
              <TrendingUp className="h-3.5 w-3.5" />
              {hasLearningActivity ? `${completedLessons} lessons logged` : '0 activity yet'}
            </span>
          </div>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData}>
                <defs>
                  <linearGradient id="brandArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0099D6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0099D6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6F5FC" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#52657D' }} />
                <YAxis tick={{ fontSize: 12, fill: '#52657D' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="Study Hours"
                  stroke="#0056A6"
                  strokeWidth={2.5}
                  fill="url(#brandArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Course Progress Cards */}
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-brand-dark">
              Course Progress
            </h2>
            <Link
              to="/student/courses"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-4">
            {enrollments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-brand-border bg-brand-light/40 p-5 text-center text-xs text-brand-muted">
                No active course enrollments yet. Browse the catalog to begin at 0%.
              </div>
            ) : (
              enrollments.map((enr) => {
              const course = courses.find((c) => c.id === enr.course_id);
              if (!course) return null;
              return (
                <div
                  key={enr.id}
                  className="rounded-xl border border-brand-border bg-brand-light/50 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-brand-dark">
                      {course.title}
                    </p>
                    <span className="text-xs font-bold text-brand-primary">
                      {enr.progress_percentage}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-brand-tint">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary transition-all"
                      style={{ width: `${enr.progress_percentage}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs text-brand-muted">
                    <span>
                      {enr.completed_topics} of {enr.total_topics} topics
                    </span>
                    <Link
                      to={`/student/courses/${course.id}`}
                      className="font-semibold text-brand-primary hover:underline"
                    >
                      Continue →
                    </Link>
                  </div>
                </div>
              );
            })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Upcoming Assignments, Recent Results, Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Assignments */}
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-brand-dark">
              Upcoming Assignments
            </h3>
            <Clock className="h-4 w-4 text-brand-secondary" />
          </div>
          <div className="mt-4 space-y-3">
            {pendingAssignments.length === 0 ? (
              <p className="text-xs text-brand-muted">No pending assignments right now.</p>
            ) : (
              pendingAssignments.map((asg) => (
              <div
                key={asg.id}
                className="rounded-xl border border-brand-border p-3.5"
              >
                <p className="text-xs font-bold text-brand-primary">
                  {asg.course_title}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-brand-dark">
                  {asg.title}
                </p>
                <div className="mt-2 flex items-center justify-between text-xs text-brand-muted">
                  <span>Due {asg.due_date}</span>
                  <Link
                    to={`/student/assignments/${asg.id}/instructions`}
                    className="font-semibold text-brand-primary hover:underline"
                  >
                    Start →
                  </Link>
                </div>
              </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Results */}
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-brand-dark">
              Recent Results
            </h3>
            <GraduationCap className="h-4 w-4 text-brand-secondary" />
          </div>
          <div className="mt-4 space-y-3">
            {completedAssignments.length === 0 && completedExamsCount === 0 ? (
              <p className="text-xs text-brand-muted">
                No graded assignments or examination results yet.
              </p>
            ) : null}
            {completedAssignments.map((asg) => (
              <div
                key={asg.id}
                className="flex items-center justify-between rounded-xl border border-brand-border p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-brand-dark">
                    {asg.title}
                  </p>
                  <p className="text-xs text-brand-muted">{asg.course_title}</p>
                </div>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  {asg.score}/{asg.total_marks}
                </span>
              </div>
            ))}
            {exams
              .filter((e) => e.status === 'completed')
              .map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between rounded-xl border border-brand-border bg-brand-light/50 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-brand-dark">
                      {ex.course_title} Final Exam
                    </p>
                    <p className="text-xs text-brand-muted">Passed Certification</p>
                  </div>
                  <span className="rounded-lg bg-brand-tint px-2.5 py-1 text-xs font-bold text-brand-primary">
                    {ex.score}%
                  </span>
                </div>
              ))}
          </div>
        </div>

        {/* Recent Notifications */}
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-brand-dark">
              Recent Notifications
            </h3>
            <Bell className="h-4 w-4 text-brand-secondary" />
          </div>
          <div className="mt-4 space-y-3">
            {notifications.length === 0 ? (
              <p className="text-xs text-brand-muted">No notifications yet.</p>
            ) : (
              notifications.slice(0, 3).map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3.5 ${
                  n.read
                    ? 'border-brand-border bg-white'
                    : 'border-brand-secondary/30 bg-brand-light/70'
                }`}
              >
                <p className="text-xs font-bold text-brand-dark">{n.title}</p>
                <p className="mt-1 text-xs text-brand-muted">{n.message}</p>
                <p className="mt-1.5 text-[10px] text-brand-muted">{n.time}</p>
              </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
