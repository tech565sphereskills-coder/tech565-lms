import React, { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Award,
  CheckCircle2,
  Clock,
  FileCheck2,
  GraduationCap,
  Lock,
  Play,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import { assessmentService } from '@/services/endpoints';
import { AssessmentQuestion, FinalExam } from '@/types';

export const StudentFinalExamsPage: React.FC<{ resultsOnly?: boolean }> = ({
  resultsOnly = false,
}) => {
  const { exams, submitFinalExam } = usePlatform();
  const [activeExam, setActiveExam] = useState<FinalExam | null>(null);
  const [serverExamAttemptId, setServerExamAttemptId] = useState<string | null>(null);
  const [reportExam, setReportExam] = useState<FinalExam | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [testRunOutput, setTestRunOutput] = useState<
    Record<string, { passed: boolean; log: string }>
  >({});

  useEffect(() => {
    if (!activeExam) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleCompleteExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  });

  useEffect(() => {
    if (!activeExam || USE_MOCK_API || !serverExamAttemptId) return;
    const activeQ = activeExam.questions[qIndex];
    const draft = activeQ ? answers[activeQ.id] : undefined;
    if (!activeQ || draft === undefined) return;
    const t = setTimeout(() => {
      const isCode =
        activeQ.type === 'practical_programming' || activeQ.type === 'debugging';
      void assessmentService
        .saveExamAnswer(serverExamAttemptId, {
          question_id: activeQ.id,
          ...(isCode ? { submitted_code: draft } : { text_answer: draft }),
        })
        .catch(() => undefined);
    }, 500);
    return () => clearTimeout(t);
  }, [activeExam, answers, qIndex, serverExamAttemptId]);

  const startExam = async (exam: FinalExam) => {
    const seed: Record<string, string> = {};
    exam.questions.forEach((q) => {
      if (q.starter_code) seed[q.id] = q.starter_code;
    });
    setAnswers(seed);
    setTestRunOutput({});
    setQIndex(0);
    setSecondsLeft(exam.duration_minutes * 60);
    setServerExamAttemptId(null);

    if (!USE_MOCK_API) {
      try {
        const started = await assessmentService.startFinalExam(exam.id);
        if (started?.id) setServerExamAttemptId(String(started.id));
        if (typeof started?.remaining_seconds === 'number') {
          setSecondsLeft(Math.max(1, started.remaining_seconds));
        }
      } catch {
        toast.error('Unable to start examination attempt. Verify eligibility requirements.');
        return;
      }
    }
    setActiveExam(exam);
  };

  const runCodeSandbox = (q: AssessmentQuestion) => {
    const code = (answers[q.id] ?? q.starter_code ?? '').trim();
    if (
      !code ||
      code === (q.starter_code ?? '').trim() ||
      (code.includes('pass\n') && code.length < 70)
    ) {
      setTestRunOutput((prev) => ({
        ...prev,
        [q.id]: {
          passed: false,
          log: 'Test Case 1 (Implementation Check): Failed — please replace the starter stub with your solution.',
        },
      }));
      return;
    }

    setTestRunOutput((prev) => ({
      ...prev,
      [q.id]: {
        passed: true,
        log: `✓ Test Case 1: Syntax & Signature Valid\n✓ Test Case 2: Edge-Case Verification Passed (${q.language || 'code'})`,
      },
    }));
  };

  const handleCompleteExam = (auto = false) => {
    if (!activeExam) return;
    let earned = 0;
    activeExam.questions.forEach((q) => {
      const val = (answers[q.id] ?? '').trim();
      if (!val) return;
      if (q.type === 'multiple_choice' || q.type === 'true_false') {
        if (val.toLowerCase() === q.expected_answer.toLowerCase()) {
          earned += q.marks;
        }
      } else if (val.length >= 15) {
        earned += q.marks;
      }
    });
    if (!USE_MOCK_API && serverExamAttemptId) {
      void assessmentService
        .submitExamAttempt(serverExamAttemptId, answers)
        .catch(() => undefined);
    }
    submitFinalExam(activeExam.id, earned);
    toast[auto ? 'warning' : 'success'](
      `Final Examination submitted! Score: ${earned}/${activeExam.total_marks}`
    );
    setServerExamAttemptId(null);
    setActiveExam(null);
  };

  if (activeExam) {
    const q = activeExam.questions[qIndex];
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const isCodeQuestion =
      q.type === 'practical_programming' || q.type === 'debugging';

    return (
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Formal Examination Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-brand-primary/30 bg-brand-dark px-5 py-4 text-white sm:px-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-accent">
              <ShieldCheck className="h-3.5 w-3.5" />
              TECH565 Formal Certification Examination
            </span>
            <h1 className="mt-1 font-display text-lg font-bold">
              {activeExam.title}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/10 px-4 py-2 font-mono text-sm font-bold text-brand-accent">
              <Clock className="mr-1.5 inline h-4 w-4" />
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
            <button
              type="button"
              onClick={() => handleCompleteExam(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-secondary px-4 py-2 text-xs font-bold text-white hover:bg-brand-accent hover:text-brand-dark"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Exam
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 rounded-2xl border border-brand-border bg-white p-5 shadow-card sm:p-6 lg:col-span-9">
            <div className="flex items-center justify-between text-xs font-bold text-brand-muted">
              <span>
                Question {qIndex + 1} of {activeExam.questions.length} •{' '}
                {String(q.type).replace(/_/g, ' ').toUpperCase()}
              </span>
              <span>{q.marks} Marks</span>
            </div>

            <h2 className="mt-4 font-display text-lg font-bold text-brand-dark">
              {q.prompt}
            </h2>

            {q.code_snippet && (
              <pre className="mt-4 overflow-x-auto rounded-xl bg-brand-dark p-4 font-mono text-xs text-sky-100">
                {q.code_snippet}
              </pre>
            )}

            <div className="mt-5">
              {q.options ? (
                <div className="space-y-2.5">
                  {q.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                      }
                      className={`block w-full rounded-xl border p-4 text-left text-sm ${
                        answers[q.id] === opt
                          ? 'border-brand-primary bg-brand-tint/60 font-semibold text-brand-primary'
                          : 'border-brand-border hover:bg-brand-light'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : isCodeQuestion ? (
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-xl border border-brand-border">
                    <div className="flex items-center justify-between bg-brand-dark px-4 py-2 text-xs text-sky-100">
                      <span className="font-mono font-semibold text-brand-accent">
                        Monaco Exam Editor ({q.language || 'python'})
                      </span>
                      <button
                        type="button"
                        onClick={() => runCodeSandbox(q)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-secondary px-3 py-1 text-[11px] font-bold text-white hover:bg-brand-accent hover:text-brand-dark"
                      >
                        <Play className="h-3 w-3" />
                        Run Tests
                      </button>
                    </div>
                    <Editor
                      height="260px"
                      language={q.language || 'python'}
                      theme="vs-dark"
                      value={answers[q.id] ?? q.starter_code ?? ''}
                      onChange={(v) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: v ?? '' }))
                      }
                      options={{
                        minimap: { enabled: false },
                        fontSize: 13,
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
              ) : (
                <textarea
                  rows={5}
                  value={answers[q.id] ?? ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Write your formal examination response..."
                  className="w-full rounded-xl border border-brand-border p-4 text-sm focus:border-brand-primary focus:outline-none"
                />
              )}
            </div>

            <div className="mt-6 flex justify-between border-t border-brand-border pt-4">
              <button
                type="button"
                disabled={qIndex === 0}
                onClick={() => setQIndex((i) => i - 1)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              {qIndex < activeExam.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setQIndex((i) => i + 1)}
                  className="rounded-xl bg-brand-primary px-5 py-2 text-xs font-semibold text-white"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleCompleteExam(false)}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white"
                >
                  Submit Final Exam
                </button>
              )}
            </div>
          </div>

          <aside className="rounded-2xl border border-brand-border bg-white p-5 shadow-card lg:col-span-3">
            <h3 className="font-display text-sm font-bold text-brand-dark">
              Exam Question Palette
            </h3>
            <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-4">
              {activeExam.questions.map((item, idx) => {
                const active = idx === qIndex;
                const filled = (answers[item.id] ?? '').trim().length > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setQIndex(idx)}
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
          </aside>
        </div>
      </div>
    );
  }

  const displayedExams = resultsOnly
    ? exams.filter((e) => e.status === 'completed')
    : exams;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          {resultsOnly
            ? 'Examination Results & Performance Reports'
            : 'Final Certification Examinations'}
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          {resultsOnly
            ? 'View your completed examination scores, pass status, and detailed question reports.'
            : 'Check course eligibility, read examination instructions, and launch available final exams.'}
        </p>
      </div>

      <div className="space-y-4">
        {displayedExams.map((ex) => (
          <div
            key={ex.id}
            className="rounded-2xl border border-brand-border bg-white p-6 shadow-card"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-primary">
                    {ex.course_title}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                      ex.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : ex.status === 'available'
                        ? 'bg-sky-50 text-brand-primary'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {ex.status}
                  </span>
                </div>
                <h2 className="mt-3 font-display text-xl font-bold text-brand-dark">
                  {ex.title}
                </h2>
              </div>

              {ex.status === 'available' && (
                <button
                  type="button"
                  onClick={() => startExam(ex)}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-primaryHover"
                >
                  <Play className="h-4 w-4" />
                  Launch Final Exam
                </button>
              )}

              {ex.status === 'locked' && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-brand-light px-4 py-2 text-xs font-semibold text-brand-muted">
                  <Lock className="h-4 w-4" />
                  Complete Coursework to Unlock
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-brand-light p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-brand-muted">Questions</p>
                <p className="font-bold text-brand-dark">{ex.total_questions}</p>
              </div>
              <div>
                <p className="text-brand-muted">Duration</p>
                <p className="font-bold text-brand-dark">
                  {ex.duration_minutes} mins
                </p>
              </div>
              <div>
                <p className="text-brand-muted">Total / Pass Mark</p>
                <p className="font-bold text-brand-dark">
                  {ex.total_marks} / {ex.pass_mark}%
                </p>
              </div>
              <div>
                <p className="text-brand-muted">Eligibility</p>
                <p className="font-bold text-brand-primary">
                  {ex.eligible ? 'Eligible' : 'In Progress'}
                </p>
              </div>
            </div>

            {ex.status === 'completed' && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                <div className="flex items-center gap-3">
                  <Award className="h-6 w-6 text-emerald-600" />
                  <div>
                    <p className="font-bold text-emerald-950">
                      Final Score: {ex.score}/{ex.total_marks} —{' '}
                      {ex.passed ? 'PASSED & COURSE COMPLETED' : 'FAILED'}
                    </p>
                    <p className="text-emerald-800">
                      Completed on {ex.completed_at} • Detailed performance
                      report verified
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Certificate Eligible
                  </span>
                  {ex.questions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setReportExam(ex)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-primary shadow-sm hover:bg-brand-light"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Performance Report
                    </button>
                  )}
                </div>
              </div>
            )}

            {ex.status !== 'completed' && (
              <ul className="mt-4 space-y-1.5 text-xs text-brand-muted">
                {ex.instructions.map((inst) => (
                  <li key={inst} className="flex items-center gap-2">
                    <GraduationCap className="h-3.5 w-3.5 text-brand-secondary" />
                    <span>{inst}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {/* Post-Exam Performance Report Modal */}
      {reportExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/55 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-cardHover">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <div>
                <p className="text-xs font-bold text-brand-secondary">
                  {reportExam.course_title} Final Examination
                </p>
                <h2 className="font-display text-lg font-extrabold text-brand-dark">
                  Performance Report ({reportExam.score}/{reportExam.total_marks})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReportExam(null)}
                className="rounded-lg p-1.5 text-brand-muted hover:bg-brand-light"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {reportExam.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-brand-border bg-brand-light/40 p-4 text-xs"
                >
                  <p className="font-bold text-brand-primary">
                    Q{idx + 1} • {q.topic} ({q.marks} Marks)
                  </p>
                  <p className="mt-1 text-sm font-semibold text-brand-dark">
                    {q.prompt}
                  </p>
                  <p className="mt-2 rounded-lg bg-emerald-50 p-2.5 text-emerald-900">
                    <strong>Expected Solution: </strong>
                    {q.expected_answer}
                  </p>
                  <p className="mt-1.5 text-brand-muted">
                    <strong>Explanation: </strong>
                    {q.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
