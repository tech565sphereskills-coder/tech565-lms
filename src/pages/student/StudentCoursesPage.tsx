import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, Landmark } from 'lucide-react';
import { usePlatform } from '@/context/PlatformContext';

export const StudentCoursesPage: React.FC = () => {
  const { courses, enrollments, tuitionReceipts } = usePlatform();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          My Enrolled Courses
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Track your module completion, remaining topics, and jump back into
          your lessons.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {enrollments.map((enr) => {
          const course = courses.find((c) => c.id === enr.course_id);
          if (!course) return null;
          const remainingTopics = Math.max(
            0,
            enr.total_topics - enr.completed_topics
          );
          const tuition = tuitionReceipts[course.id];

          return (
            <div
              key={enr.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-white shadow-card"
            >
              <div className="relative h-44 bg-brand-tint">
                <img
                  src={course.image_url}
                  alt={course.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-brand-primary">
                  {course.category}
                </span>
                <span className="absolute bottom-3 right-3 rounded-lg bg-brand-dark/85 px-2.5 py-1 text-xs font-semibold text-white">
                  {enr.progress_percentage}% Complete
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-brand-dark">
                    {course.title}
                  </h2>
                  <span className="rounded-md bg-brand-tint px-2 py-0.5 text-[11px] font-bold text-brand-primary">
                    {enr.selected_level || course.level}
                  </span>
                </div>
                <p className="mt-1.5 flex-1 text-sm text-brand-muted">
                  {course.short_description}
                </p>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-brand-ink">Course Progress</span>
                    <span className="text-brand-primary">
                      {enr.progress_percentage}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-brand-tint">
                    <div
                      className="h-full rounded-full bg-brand-primary"
                      style={{ width: `${enr.progress_percentage}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-brand-light p-3 text-xs">
                  <div className="flex items-center gap-1.5 text-brand-ink">
                    <CheckCircle2 className="h-3.5 w-3.5 text-brand-secondary" />
                    <span>{enr.completed_topics} Completed</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-brand-muted">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{remainingTopics} Remaining</span>
                  </div>
                </div>

                {tuition && (
                  <div
                    className={`mt-3 flex items-center justify-between rounded-xl px-3 py-2 text-[11px] font-bold ${
                      tuition.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : tuition.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Landmark className="h-3.5 w-3.5" />
                      Tuition Status
                    </span>
                    <span className="capitalize">
                      {tuition.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                )}

                <div className="mt-4 flex gap-2.5">
                  <Link
                    to={`/student/courses/${course.id}`}
                    className="flex-1 rounded-xl border border-brand-border py-2.5 text-center text-xs font-semibold text-brand-ink hover:border-brand-primary hover:text-brand-primary"
                  >
                    Course Details
                  </Link>
                  <Link
                    to={`/student/lessons?course=${course.id}`}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-primary py-2.5 text-xs font-semibold text-white hover:bg-brand-primaryHover"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Continue Learning
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
