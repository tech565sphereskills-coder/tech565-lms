import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  PlusCircle,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { toast } from 'sonner';
import { COURSES } from '@/data/courses';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import { assessmentService } from '@/services/endpoints';
import {
  AssessmentQuestion,
  Assignment,
  CourseLevel,
  QuestionType,
} from '@/types';

const QUESTION_TYPE_OPTIONS: { value: QuestionType; label: string }[] = [
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'true_false', label: 'True or False' },
  { value: 'fill_in_gap', label: 'Fill in the Gap' },
  { value: 'short_theory', label: 'Short Theory' },
  { value: 'long_theory', label: 'Long Theory' },
  { value: 'practical_programming', label: 'Practical Programming' },
  { value: 'debugging', label: 'Debugging' },
  { value: 'code_output', label: 'Code Output Prediction' },
];

export const AiAssessmentStudioPage: React.FC = () => {
  const { courses, addGeneratedAssignment, submissions, gradeSubmission } = usePlatform();
  const availableCourses = courses.length > 0 ? courses : COURSES;

  const [courseId, setCourseId] = useState(availableCourses[0]?.id || 'course-1');
  const [topic, setTopic] = useState('Functions, Error Handling & Clean Code');
  const [difficulty, setDifficulty] = useState<CourseLevel>('Intermediate');
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    'multiple_choice',
    'practical_programming',
    'debugging',
  ]);
  const [questionCount, setQuestionCount] = useState(4);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [totalMarks, setTotalMarks] = useState(100);
  const [generatedQuestions, setGeneratedQuestions] = useState<
    AssessmentQuestion[]
  >([]);
  const [activeTab, setActiveTab] = useState<'generator' | 'ai-grading'>(
    'generator'
  );

  const selectedCourse =
    availableCourses.find((c) => c.id === courseId) || availableCourses[0];

  const toggleType = (t: QuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(t)
        ? prev.length > 1
          ? prev.filter((item) => item !== t)
          : prev
        : [...prev, t]
    );
  };

  const handleGenerate = async () => {
    if (!USE_MOCK_API) {
      try {
        const res = await assessmentService.generateAIQuestions({
          course: selectedCourse.id,
          topic_label: topic,
          difficulty,
          question_types: selectedTypes,
          number_of_questions: questionCount,
          total_marks: totalMarks,
        });
        const apiQuestions = Array.isArray(res.questions)
          ? (res.questions as Array<Record<string, unknown>>).map((q, idx) => ({
              id: String(q.id ?? `ai-q-${Date.now()}-${idx}`),
              type: String(q.question_type ?? 'multiple_choice') as QuestionType,
              topic: String(q.topic_label ?? topic),
              marks: Number(q.marks ?? Math.round(totalMarks / questionCount)),
              prompt: String(q.question_text ?? ''),
              expected_answer: String(q.expected_answer ?? ''),
              explanation: String(q.explanation ?? ''),
            }))
          : [];
        if (apiQuestions.length > 0) {
          setGeneratedQuestions(apiQuestions);
          toast.success(
            `Generated ${apiQuestions.length} ${difficulty} questions via AI Engine (pending approval).`
          );
          return;
        }
        toast.info('AI generation job queued. Refresh question bank shortly.');
        return;
      } catch {
        toast.error(
          'AI Engine unavailable. Ensure OPENAI_API_KEY is configured on the server.'
        );
        return;
      }
    }

    const marksPerQ = Math.round(totalMarks / questionCount);
    const created: AssessmentQuestion[] = Array.from({
      length: questionCount,
    }).map((_, idx) => {
      const qType = selectedTypes[idx % selectedTypes.length];
      const qId = `ai-q-${Date.now()}-${idx}`;
      if (qType === 'multiple_choice') {
        return {
          id: qId,
          type: 'multiple_choice',
          topic,
          marks: marksPerQ,
          prompt: `[AI Generated • ${difficulty}] In ${selectedCourse.title} (${topic}), which approach best maintains reliability and readability?`,
          options: [
            'Modular single-purpose functions with explicit validation',
            'Deeply nested global state mutations',
            'Suppressing all runtime exceptions silently',
            'Hardcoding configuration secrets inside source code',
          ],
          expected_answer:
            'Modular single-purpose functions with explicit validation',
          explanation:
            'Single-purpose functions with explicit input validation isolate bugs and make unit testing straightforward.',
        };
      }
      if (qType === 'true_false') {
        return {
          id: qId,
          type: 'true_false',
          topic,
          marks: marksPerQ,
          prompt: `[AI Generated • ${difficulty}] True or False: Automated unit tests in ${selectedCourse.title} eliminate the need for input validation at runtime boundaries.`,
          options: ['True', 'False'],
          expected_answer: 'False',
          explanation:
            'Unit tests verify logic during development, while runtime boundary validation protects production against unexpected user/API inputs.',
        };
      }
      if (qType === 'practical_programming' || qType === 'debugging') {
        return {
          id: qId,
          type: qType,
          topic,
          marks: marksPerQ,
          language: selectedCourse.default_language || 'python',
          starter_code: `// ${selectedCourse.title} ${qType} task on ${topic}\nfunction solveTask(input) {\n  // TODO: implement clean solution\n}\n`,
          prompt: `[AI Generated • ${difficulty}] Implement or debug a ${selectedCourse.title} solution demonstrating "${topic}" with edge-case handling.`,
          expected_answer: `Clean implementation handling empty/invalid inputs and returning deterministic output for ${topic}.`,
          explanation:
            'Strong solutions guard against edge cases early and avoid unintended side effects.',
        };
      }
      return {
        id: qId,
        type: qType,
        topic,
        marks: marksPerQ,
        prompt: `[AI Generated • ${difficulty}] Explain a production best practice in ${selectedCourse.title} specifically related to ${topic}.`,
        expected_answer: `Apply separation of concerns, clear naming, and boundary validation when implementing ${topic}.`,
        explanation: `Understanding ${topic} ensures maintainable systems as codebase complexity scales.`,
      };
    });

    setGeneratedQuestions(created);
    toast.success(
      `Generated ${created.length} ${difficulty} questions for ${selectedCourse.title}!`
    );
  };

  const handlePublishAssignment = () => {
    if (generatedQuestions.length === 0) return;
    const newAsg: Assignment = {
      id: `asg-ai-${Date.now()}`,
      title: `AI Assessment: ${selectedCourse.title} — ${topic}`,
      course_id: selectedCourse.id,
      course_title: selectedCourse.title,
      topic,
      difficulty,
      total_marks: totalMarks,
      duration_minutes: durationMinutes,
      due_date: '2026-12-28',
      status: 'pending',
      allow_retry: true,
      instructions: [
        `AI-curated ${difficulty} assessment covering ${topic}.`,
        'Complete all sections before the countdown timer expires.',
      ],
      submission_rules: ['Autosave enabled throughout assessment.'],
      questions: generatedQuestions,
    };
    addGeneratedAssignment(newAsg);
    toast.success('Published AI Assignment to Student Assignments Portal!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-primary">
            <Sparkles className="h-3.5 w-3.5 text-brand-secondary" />
            TECH565 AI Assessment Studio
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-brand-dark">
            AI Question Generator & Grading Review
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Configure topic, difficulty, question formats, and marks to generate
            assessments or review AI-assisted grading explanations.
          </p>
        </div>

        <div className="flex rounded-xl border border-brand-border bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              activeTab === 'generator'
                ? 'bg-brand-primary text-white'
                : 'text-brand-muted hover:text-brand-dark'
            }`}
          >
            AI Assignment Generator
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ai-grading')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              activeTab === 'ai-grading'
                ? 'bg-brand-primary text-white'
                : 'text-brand-muted hover:text-brand-dark'
            }`}
          >
            AI Grading Review
          </button>
        </div>
      </div>

      {activeTab === 'generator' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Configuration Form */}
          <div className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card lg:col-span-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
              <Cpu className="h-4 w-4 text-brand-secondary" />
              Assessment Parameters
            </h2>

            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Course Selection
              </label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                {COURSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Topic Selection
              </label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Difficulty Level
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['Beginner', 'Intermediate', 'Advanced'] as CourseLevel[]).map(
                  (lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`rounded-xl border py-2 text-xs font-semibold ${
                        difficulty === lvl
                          ? 'border-brand-primary bg-brand-tint text-brand-primary'
                          : 'border-brand-border text-brand-muted'
                      }`}
                    >
                      {lvl}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-dark">
                Question Type Selection
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {QUESTION_TYPE_OPTIONS.map((opt) => {
                  const active = selectedTypes.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleType(opt.value)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        active
                          ? 'border-brand-primary bg-brand-primary text-white'
                          : 'border-brand-border bg-brand-light/40 text-brand-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-brand-dark">
                  Questions
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value) || 1)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-dark">
                  Duration (m)
                </label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 15)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-dark">
                  Total Marks
                </label>
                <input
                  type="number"
                  min={10}
                  max={200}
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value) || 50)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3 text-sm font-semibold text-white hover:bg-brand-primaryHover"
            >
              <Wand2 className="h-4 w-4" />
              Generate AI Questions
            </button>
          </div>

          {/* Generated Preview & Detailed Explanation Review */}
          <div className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-brand-dark">
                  Generated Questions & Explanation Review
                </h2>
                <p className="text-xs text-brand-muted">
                  Review expected answers and detailed explanations before
                  publishing.
                </p>
              </div>
              {generatedQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={handlePublishAssignment}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <PlusCircle className="h-4 w-4" />
                  Publish Assignment
                </button>
              )}
            </div>

            {generatedQuestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-brand-border bg-brand-light/40 p-12 text-center text-sm text-brand-muted">
                Configure your course, topic, difficulty, and question types on
                the left, then click <strong>Generate AI Questions</strong>.
              </div>
            ) : (
              <div className="space-y-4">
                {generatedQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-brand-border bg-brand-light/30 p-4"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-brand-primary">
                      <span>
                        Q{idx + 1} • {q.type.replace(/_/g, ' ').toUpperCase()}
                      </span>
                      <span>{q.marks} Marks</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-brand-dark">
                      {q.prompt}
                    </p>
                    <p className="mt-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-900">
                      <strong>Expected Answer: </strong>
                      {q.expected_answer}
                    </p>
                    <p className="mt-2 rounded-lg bg-white p-2.5 text-xs text-brand-muted">
                      <strong className="text-brand-primary">
                        Detailed Explanation:{' '}
                      </strong>
                      {q.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* AI GRADING REVIEW */
        <div className="space-y-4">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="rounded-2xl border border-brand-border bg-white p-6 shadow-card"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-primary">
                    {sub.course_title}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-bold text-brand-dark">
                    {sub.assignment_title}
                  </h3>
                  <p className="text-xs text-brand-muted">
                    Student: <strong>{sub.student_name}</strong> • Submitted{' '}
                    {sub.submitted_at}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-brand-muted">AI Suggested Score</p>
                  <p className="font-display text-2xl font-extrabold text-brand-primary">
                    {sub.ai_suggested_score}/{sub.total_marks}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-brand-border bg-brand-light/70 p-4 text-xs">
                <p className="font-bold text-brand-primary">
                  AI Detailed Explanation & Evaluation Note:
                </p>
                <p className="mt-1 text-brand-ink">{sub.ai_feedback}</p>
              </div>

              <div className="mt-4 flex justify-end">
                {sub.status === 'graded' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Approved & Graded ({sub.score}/{sub.total_marks})
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      gradeSubmission(
                        sub.id,
                        sub.ai_suggested_score ?? 80,
                        sub.ai_feedback ?? 'Approved AI grading review.'
                      );
                      toast.success(`Approved grade for ${sub.student_name}!`);
                    }}
                    className="rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
                  >
                    Approve AI Grade & Publish
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
