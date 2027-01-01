import React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  RotateCcw,
} from 'lucide-react';
import { usePlatform } from '@/context/PlatformContext';

interface StudentAssignmentsPageProps {
  mode?: 'all' | 'history' | 'reviews';
}

export const StudentAssignmentsPage: React.FC<StudentAssignmentsPageProps> = ({
  mode = 'all',
}) => {
  const { assignments } = usePlatform();

  const items =
    mode === 'history' || mode === 'reviews'
      ? assignments.filter((a) => a.status === 'graded' || a.status === 'submitted')
      : assignments;

  const heading =
    mode === 'history'
      ? 'Assignment History'
      : mode === 'reviews'
      ? 'Assignment Reviews & Feedback'
      : 'Assignments & Practical Assessments';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          {heading}
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Complete topic assessments across multiple choice, theory, debugging,
          and live Monaco programming tasks.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {items.map((asg) => {
          const pct =
            asg.score !== undefined
              ? Math.round((asg.score / asg.total_marks) * 100)
              : null;

          return (
            <div
              key={asg.id}
              className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-6 shadow-card"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-primary">
                    {asg.course_title} • {asg.difficulty}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                      asg.status === 'graded'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {asg.status.replace('_', ' ')}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-lg font-bold text-brand-dark">
                  {asg.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-brand-muted">
                  Topic: {asg.topic}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-brand-light p-3 text-xs">
                  <div>
                    <p className="text-brand-muted">Total Marks</p>
                    <p className="font-bold text-brand-dark">{asg.total_marks}</p>
                  </div>
                  <div>
                    <p className="text-brand-muted">Duration</p>
                    <p className="font-bold text-brand-dark">
                      {asg.duration_minutes} mins
                    </p>
                  </div>
                  <div>
                    <p className="text-brand-muted">Due Date</p>
                    <p className="font-bold text-brand-dark">{asg.due_date}</p>
                  </div>
                </div>

                {mode === 'reviews' && asg.instructor_feedback && (
                  <div className="mt-4 rounded-xl border border-brand-border bg-brand-light/70 p-3.5 text-xs">
                    <p className="font-bold text-brand-primary">
                      Instructor Feedback:
                    </p>
                    <p className="mt-1 text-brand-ink">
                      {asg.instructor_feedback}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-brand-border pt-4">
                {pct !== null ? (
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Score: {asg.score}/{asg.total_marks} ({pct}%)
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-brand-muted">
                    <Clock className="h-4 w-4 text-brand-secondary" />
                    {asg.questions.length} Questions
                  </div>
                )}

                <div className="flex gap-2">
                  {asg.status === 'graded' ? (
                    <>
                      <Link
                        to={`/student/assignments/${asg.id}/review`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold text-brand-ink hover:border-brand-primary"
                      >
                        <FileCheck2 className="h-3.5 w-3.5" />
                        View Review
                      </Link>
                      {asg.allow_retry && (
                        <Link
                          to={`/student/assignments/${asg.id}/instructions`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-semibold text-white hover:bg-brand-primaryHover"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Retry
                        </Link>
                      )}
                    </>
                  ) : (
                    <Link
                      to={`/student/assignments/${asg.id}/instructions`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-primaryHover"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      Start Assignment
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
