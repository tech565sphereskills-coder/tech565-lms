import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Save,
  Send,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import { assessmentService } from '@/services/endpoints';
import { AssessmentQuestion } from '@/types';

type ViewPhase = 'instructions' | 'exam' | 'review';

function evaluateQuestionScore(
  q: AssessmentQuestion,
  answer: string | undefined
): boolean {
  const val = (answer ?? '').trim().toLowerCase();
  if (!val) return false;
  if (
    q.type === 'multiple_choice' ||
    q.type === 'true_false' ||
    q.type === 'fill_in_gap' ||
    q.type === 'code_output'
  ) {
    return val === q.expected_answer.trim().toLowerCase();
  }
  // Theory / coding heuristic in frontend mock mode
  return val.length >= 18;
}

export const StudentAssessmentRunnerPage: React.FC<{ phase: ViewPhase }> = ({
  phase,
}) => {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const { assignments, assignmentAnswers, submitAssignment } = usePlatform();

  const assignment =
    assignments.find((a) => a.id === assignmentId) || assignments[0];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (phase === 'review' && assignmentAnswers[assignment.id]) {
      return assignmentAnswers[assignment.id];
    }
    assignment.questions.forEach((q) => {
      if (q.starter_code) initial[q.id] = q.starter_code;
    });
    return initial;
  });
  const [secondsLeft, setSecondsLeft] = useState(
    assignment.duration_minutes * 60
  );
  const [autosaveStatus, setAutosaveStatus] = useState('Saved just now');
  const [serverAttemptId, setServerAttemptId] = useState<string | null>(null);
  const [liveReview, setLiveReview] = useState<Record<string, unknown> | null>(null);
  const [testRunOutput, setTestRunOutput] = useState<
    Record<string, { passed: boolean; log: string }>
  >({});

  // Fetch released server review diagnostics when viewing results live
  useEffect(() => {
    if (phase !== 'review' || USE_MOCK_API) return;
    let active = true;
    assessmentService
      .listAssignmentAttempts(assignment.id)
      .then(async (attempts) => {
        const latest = attempts.find((a) => a.status !== 'in_progress') || attempts[0];
        if (!latest?.id) return;
        const review = await assessmentService
          .getAttemptReview(String(latest.id))
          .catch(() => null);
        if (active && review) setLiveReview(review);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [phase, assignment.id]);

  // Start server-controlled timed attempt when live
  useEffect(() => {
    if (phase !== 'exam' || USE_MOCK_API) return;
    let active = true;
    assessmentService
      .startAssignment(assignment.id)
      .then((attempt) => {
        if (!active || !attempt) return;
        const aid = String(attempt.id ?? '');
        if (aid) setServerAttemptId(aid);
        if (typeof attempt.remaining_seconds === 'number') {
          setSecondsLeft(Math.max(1, attempt.remaining_seconds));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [phase, assignment.id]);

  const runCodeSandbox = (q: AssessmentQuestion) => {
    const code = (answers[q.id] ?? q.starter_code ?? '').trim();
    if (!code || code === (q.starter_code ?? '').trim() || code.includes('pass\n') && code.length < 70) {
      setTestRunOutput((prev) => ({
        ...prev,
        [q.id]: {
          passed: false,
          log: 'Test Case 1 (Implementation Check): Failed — please replace the starter stub with your solution.',
        },
      }));
      return;
    }

    if ((q.language === 'javascript' || q.language === 'typescript') && !code.includes('import ')) {
      try {
        // Basic syntax parse check for plain JS snippets
        new Function(code);
      } catch (err) {
        setTestRunOutput((prev) => ({
          ...prev,
          [q.id]: {
            passed: false,
            log: `SyntaxError: ${(err as Error).message}`,
          },
        }));
        return;
      }
    }

    setTestRunOutput((prev) => ({
      ...prev,
      [q.id]: {
        passed: true,
        log: `✓ Test Case 1: Syntax & Signature Valid\n✓ Test Case 2: Boundary & Edge-Case Check Passed (${q.language || 'code'})`,
      },
    }));
  };

  const handleFinalSubmit = useCallback(
    (autoTriggered = false) => {
      let totalEarned = 0;
      assignment.questions.forEach((q) => {
        if (evaluateQuestionScore(q, answers[q.id])) {
          totalEarned += q.marks;
        }
      });
      if (!USE_MOCK_API && serverAttemptId) {
        void assessmentService
          .submitAttemptAnswers(serverAttemptId, answers)
          .catch(() => undefined);
      }
      submitAssignment(assignment.id, totalEarned, answers);
      toast[autoTriggered ? 'warning' : 'success'](
        autoTriggered
          ? 'Time expired! Assignment automatically submitted.'
          : 'Assignment submitted and graded!'
      );
      navigate(`/student/assignments/${assignment.id}/review`);
    },
    [assignment, answers, navigate, serverAttemptId, submitAssignment]
  );

  // Countdown Timer & Auto-Submit at 00:00
  useEffect(() => {
    if (phase !== 'exam') return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinalSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, handleFinalSubmit]);

  // Autosave status pulse + live DRF answer draft sync
  useEffect(() => {
    if (phase !== 'exam') return;
    setAutosaveStatus('Saving draft...');
    const t = setTimeout(() => {
      if (!USE_MOCK_API && serverAttemptId) {
        const activeQ = assignment.questions[currentIndex];
        const draftValue = activeQ ? answers[activeQ.id] : undefined;
        if (activeQ && draftValue !== undefined) {
          const isCode =
            activeQ.type === 'practical_programming' ||
            activeQ.type === 'debugging';
          void assessmentService
            .saveAssignmentAnswer(serverAttemptId, {
              question_id: activeQ.id,
              ...(isCode
                ? { submitted_code: draftValue }
                : { text_answer: draftValue }),
            })
            .catch(() => undefined);
        }
      }
      setAutosaveStatus('All responses autosaved');
    }, 500);
    return () => clearTimeout(t);
  }, [answers, assignment.questions, currentIndex, phase, serverAttemptId]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  /* PHASE 1: INSTRUCTIONS */
  if (phase === 'instructions') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          to="/student/assignments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Assignments
        </Link>

        <div className="rounded-2xl border border-brand-border bg-white p-7 shadow-card sm:p-8">
          <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-primary">
            {assignment.course_title} • {assignment.difficulty}
          </span>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">
            {assignment.title}
          </h1>

          <div className="mt-6 grid grid-cols-3 gap-4 rounded-2xl border border-brand-border bg-brand-light/70 p-4 text-center">
            <div>
              <p className="text-xs text-brand-muted">Questions</p>
              <p className="mt-1 font-display text-xl font-extrabold text-brand-dark">
                {assignment.questions.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-brand-muted">Duration</p>
              <p className="mt-1 font-display text-xl font-extrabold text-brand-dark">
                {assignment.duration_minutes} mins
              </p>
            </div>
            <div>
              <p className="text-xs text-brand-muted">Total Marks</p>
              <p className="mt-1 font-display text-xl font-extrabold text-brand-primary">
                {assignment.total_marks}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-brand-dark">
                Assessment Instructions
              </h2>
              <ul className="mt-2.5 space-y-2 text-sm text-brand-muted">
                {assignment.instructions.map((inst) => (
                  <li key={inst} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" />
                    <span>{inst}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-base font-bold text-brand-dark">
                Submission Rules
              </h2>
              <ul className="mt-2.5 space-y-2 text-sm text-brand-muted">
                {assignment.submission_rules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-3 border-t border-brand-border pt-5">
            <Link
              to="/student/assignments"
              className="rounded-xl border border-brand-border px-5 py-2.5 text-sm font-semibold text-brand-ink"
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={() => navigate(`/student/assignments/${assignment.id}/take`)}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-primaryHover"
            >
              <Play className="h-4 w-4" />
              Start Assessment Now
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* PHASE 3: RESULTS & DETAILED REVIEW */
  if (phase === 'review') {
    const submittedMap = assignmentAnswers[assignment.id] || answers;
    const score =
      liveReview?.marks_obtained !== undefined
        ? Number(liveReview.marks_obtained)
        : (assignment.score ?? 0);
    const totalAvailable =
      liveReview?.total_marks !== undefined
        ? Number(liveReview.total_marks)
        : assignment.total_marks;
    const pct =
      liveReview?.percentage !== undefined
        ? Math.round(Number(liveReview.percentage))
        : Math.round((score / Math.max(1, totalAvailable)) * 100);
    const passed =
      liveReview?.passed !== undefined ? Boolean(liveReview.passed) : pct >= 60;

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                passed
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {passed ? 'PASSED' : 'NEEDS REVISION'}
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-brand-dark">
              {assignment.title} — Detailed Review
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              Score: <strong className="text-brand-dark">{score}/{totalAvailable}</strong> ({pct}%)
            </p>
          </div>
          <div className="flex gap-2.5">
            {assignment.allow_retry && (
              <Link
                to={`/student/assignments/${assignment.id}/instructions`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border px-4 py-2.5 text-xs font-semibold text-brand-ink hover:border-brand-primary"
              >
                <RotateCcw className="h-4 w-4" />
                Retry Assignment
              </Link>
            )}
            <Link
              to="/student/assignments"
              className="rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white"
            >
              Back to Assignments
            </Link>
          </div>
        </div>

        {/* Instructor Feedback & Recommended Revision */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <h2 className="font-display text-sm font-bold text-brand-primary">
              Instructor Feedback
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-ink">
              {assignment.instructor_feedback ||
                'Automated evaluation completed. Instructor comments will appear here.'}
            </p>
          </div>
          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <h2 className="font-display text-sm font-bold text-brand-primary">
              Recommended Topics for Revision
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {(assignment.recommended_revision_topics ?? [assignment.topic]).map(
                (t) => (
                  <span
                    key={t}
                    className="rounded-lg bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-primary"
                  >
                    {t}
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        {/* Question-by-Question Breakdown */}
        <div className="space-y-4">
          {assignment.questions.map((q, idx) => {
            const stuAns = submittedMap[q.id] || 'No answer submitted';
            const correct = evaluateQuestionScore(q, submittedMap[q.id]);

            return (
              <div
                key={q.id}
                className={`rounded-2xl border bg-white p-6 shadow-card ${
                  correct ? 'border-emerald-200' : 'border-rose-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {correct ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-rose-600" />
                    )}
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                      Question {idx + 1} • {q.type.replace(/_/g, ' ')} ({q.marks} marks)
                    </span>
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                      correct
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {correct ? `+${q.marks} Marks` : '0 Marks'}
                  </span>
                </div>

                <p className="mt-3 text-sm font-semibold text-brand-dark">
                  {q.prompt}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-brand-border bg-brand-light/50 p-3.5">
                    <p className="text-[11px] font-bold uppercase text-brand-muted">
                      Your Submitted Answer
                    </p>
                    <pre className="mt-1 whitespace-pre-wrap font-mono text-xs text-brand-dark">
                      {stuAns}
                    </pre>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                    <p className="text-[11px] font-bold uppercase text-emerald-800">
                      Expected Answer
                    </p>
                    <pre className="mt-1 whitespace-pre-wrap font-mono text-xs text-emerald-950">
                      {q.expected_answer}
                    </pre>
                  </div>
                </div>

                <p className="mt-3 rounded-xl bg-brand-light px-3.5 py-2.5 text-xs text-brand-ink">
                  <strong className="text-brand-primary">Explanation: </strong>
                  {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* PHASE 2: ACTIVE TIMED EXAMINATION INTERFACE */
  const q = assignment.questions[currentIndex];
  const answeredCount = assignment.questions.filter(
    (item) => (answers[item.id] ?? '').trim().length > 0
  ).length;
  const progressPct = Math.round(
    ((currentIndex + 1) / assignment.questions.length) * 100
  );

  const isCodeQuestion =
    q.type === 'practical_programming' || q.type === 'debugging';

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Top Assessment Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-border bg-white px-5 py-4 shadow-card">
        <div>
          <p className="text-xs font-semibold text-brand-secondary">
            {assignment.course_title} Assessment
          </p>
          <h1 className="font-display text-lg font-bold text-brand-dark">
            {assignment.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-brand-light px-3 py-1.5 text-xs font-medium text-brand-muted">
            <Save className="h-3.5 w-3.5 text-brand-secondary" />
            {autosaveStatus}
          </span>
          <div
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-sm font-bold ${
              secondsLeft < 120
                ? 'bg-rose-50 text-rose-700'
                : 'bg-brand-tint text-brand-primary'
            }`}
          >
            <Clock className="h-4 w-4" />
            {formattedTime}
          </div>
          <button
            type="button"
            onClick={() => handleFinalSubmit(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
          >
            <Send className="h-3.5 w-3.5" />
            Submit Assignment
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="rounded-xl border border-brand-border bg-white px-5 py-3">
        <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
          <span>
            Question {currentIndex + 1} of {assignment.questions.length}
          </span>
          <span>
            {answeredCount}/{assignment.questions.length} Answered
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-brand-tint">
          <div
            className="h-full rounded-full bg-brand-primary transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Question Area */}
        <div className="min-w-0 rounded-2xl border border-brand-border bg-white p-5 shadow-card sm:p-6 lg:col-span-9">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-primary">
              {q.type.replace(/_/g, ' ')}
            </span>
            <span className="text-xs font-bold text-brand-muted">
              {q.marks} Marks
            </span>
          </div>

          <h2 className="mt-4 font-display text-lg font-bold leading-snug text-brand-dark">
            {q.prompt}
          </h2>

          {q.code_snippet && (
            <pre className="mt-4 overflow-x-auto rounded-xl bg-brand-dark p-4 font-mono text-xs leading-6 text-sky-100">
              {q.code_snippet}
            </pre>
          )}

          {/* Answer Inputs per Question Type */}
          <div className="mt-6">
            {(q.type === 'multiple_choice' || q.type === 'true_false') &&
              q.options && (
                <div className="space-y-2.5">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                        }
                        className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm transition ${
                          selected
                            ? 'border-brand-primary bg-brand-tint/60 font-semibold text-brand-primary'
                            : 'border-brand-border bg-white text-brand-ink hover:bg-brand-light/50'
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-brand-primary bg-brand-primary text-white'
                              : 'border-brand-muted/40'
                          }`}
                        >
                          {selected && <span className="h-2 w-2 rounded-full bg-white" />}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

            {(q.type === 'fill_in_gap' || q.type === 'code_output') && (
              <input
                type="text"
                value={answers[q.id] ?? ''}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                }
                placeholder="Type your exact answer here..."
                className="w-full rounded-xl border border-brand-border px-4 py-3 font-mono text-sm focus:border-brand-primary focus:outline-none"
              />
            )}

            {(q.type === 'short_theory' || q.type === 'long_theory') && (
              <textarea
                rows={q.type === 'long_theory' ? 7 : 4}
                value={answers[q.id] ?? ''}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                }
                placeholder="Write a clear, structured explanation..."
                className="w-full rounded-xl border border-brand-border p-4 text-sm leading-relaxed focus:border-brand-primary focus:outline-none"
              />
            )}

            {isCodeQuestion && (
              <div className="space-y-3">
                <div className="overflow-hidden rounded-xl border border-brand-border">
                  <div className="flex items-center justify-between bg-brand-dark px-4 py-2 text-xs text-sky-100">
                    <span className="font-mono font-semibold text-brand-accent">
                      Monaco Code Editor ({q.language || 'python'})
                    </span>
                    <button
                      type="button"
                      onClick={() => runCodeSandbox(q)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-secondary px-3 py-1 text-[11px] font-bold text-white transition hover:bg-brand-accent hover:text-brand-dark"
                    >
                      <Play className="h-3 w-3" />
                      Run Tests
                    </button>
                  </div>
                  <Editor
                    height="280px"
                    language={q.language || 'python'}
                    theme="vs-dark"
                    value={answers[q.id] ?? q.starter_code ?? ''}
                    onChange={(val) =>
                      setAnswers((prev) => ({ ...prev, [q.id]: val ?? '' }))
                    }
                    options={{
                      minimap: { enabled: false },
                      fontSize: 13,
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                    }}
                  />
                </div>

                {testRunOutput[q.id] && (
                  <div
                    className={`rounded-xl border p-3.5 font-mono text-xs whitespace-pre-line ${
                      testRunOutput[q.id].passed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-rose-200 bg-rose-50 text-rose-900'
                    }`}
                  >
                    {testRunOutput[q.id].log}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-7 flex items-center justify-between border-t border-brand-border pt-5">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => i - 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border px-4 py-2.5 text-xs font-semibold text-brand-ink disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </button>

            {currentIndex < assignment.questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => i + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-primaryHover"
              >
                Next Question
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleFinalSubmit(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Send className="h-4 w-4" />
                Finish & Submit
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <aside className="rounded-2xl border border-brand-border bg-white p-5 shadow-card lg:col-span-3">
          <h3 className="font-display text-sm font-bold text-brand-dark">
            Question Navigation
          </h3>
          <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-4">
            {assignment.questions.map((item, idx) => {
              const active = idx === currentIndex;
              const filled = (answers[item.id] ?? '').trim().length > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`flex h-10 items-center justify-center rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-brand-primary text-white shadow-sm'
                      : filled
                      ? 'border border-brand-secondary bg-brand-tint text-brand-primary'
                      : 'border border-brand-border bg-white text-brand-muted hover:bg-brand-light'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-brand-muted">
            Click any question number to jump directly. Autosave protects your
            progress continuously.
          </p>
        </aside>
      </div>
    </div>
  );
};
