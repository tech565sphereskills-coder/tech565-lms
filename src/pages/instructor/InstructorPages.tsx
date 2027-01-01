import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Mail,
  Plus,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import { assessmentService, gradingService } from '@/services/endpoints';
import { getModulesForCourse } from '@/data/lmsData';

export const InstructorOverviewPage: React.FC = () => {
  const { courses, students, assignments, submissions } = usePlatform();
  const pendingSubs = submissions.filter((s) => s.status === 'pending_review');

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-brand-dark to-brand-primary p-6 text-white shadow-soft">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
          TECH565 Instructor Workspace
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
          Instructor Dashboard Overview
        </h1>
        <p className="mt-1.5 text-sm text-sky-100">
          Monitor assigned students, review coding submissions, and guide
          learners toward certification.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Assigned Students', value: students.length, icon: Users },
          { label: 'Active Courses', value: courses.length, icon: BookOpen },
          { label: 'Published Assignments', value: assignments.length, icon: ClipboardCheck },
          { label: 'Pending Reviews', value: pendingSubs.length, icon: CheckCircle2 },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-muted">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-brand-primary" />
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-brand-dark">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <h2 className="font-display text-lg font-bold text-brand-dark">
            Assigned Courses
          </h2>
          <div className="mt-4 space-y-3">
            {courses.slice(0, 4).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-brand-border p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-brand-dark">{c.title}</p>
                  <p className="text-xs text-brand-muted">
                    {c.category} • {c.total_lessons} Lessons
                  </p>
                </div>
                <span className="rounded-lg bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-primary">
                  {c.level}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <h2 className="font-display text-lg font-bold text-brand-dark">
            Recent Student Submissions
          </h2>
          <div className="mt-4 space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between rounded-xl border border-brand-border p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-brand-dark">
                    {sub.student_name}
                  </p>
                  <p className="text-xs text-brand-muted">
                    {sub.assignment_title}
                  </p>
                </div>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    sub.status === 'graded'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {sub.status === 'graded'
                    ? `${sub.score}/${sub.total_marks}`
                    : 'Needs Review'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const InstructorStudentsPage: React.FC = () => {
  const { students, composeMessage } = usePlatform();
  const [search, setSearch] = useState('');
  const [messageTarget, setMessageTarget] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const filteredStudents = students.filter(
    (stu) =>
      `${stu.first_name} ${stu.last_name}`
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      stu.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageTarget || !subject.trim() || !body.trim()) return;
    composeMessage(
      messageTarget,
      subject,
      body,
      'Oludare Micheal',
      'instructor'
    );
    toast.success(`Message sent to ${messageTarget}`);
    setMessageTarget(null);
    setSubject('');
    setBody('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          My Assigned Students ({filteredStudents.length})
        </h1>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-xs focus:border-brand-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-brand-border bg-brand-light text-xs font-bold uppercase text-brand-muted">
            <tr>
              <th className="px-5 py-3.5">Student</th>
              <th className="px-5 py-3.5">Email</th>
              <th className="px-5 py-3.5">Learning Mode</th>
              <th className="px-5 py-3.5">Enrolled Courses</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {filteredStudents.map((stu) => (
              <tr key={stu.id} className="hover:bg-brand-light/40">
                <td className="px-5 py-4 font-semibold text-brand-dark">
                  {stu.first_name} {stu.last_name}
                </td>
                <td className="px-5 py-4 text-brand-muted">{stu.email}</td>
                <td className="px-5 py-4 text-xs font-medium text-brand-primary">
                  {stu.learning_preference}
                </td>
                <td className="px-5 py-4">
                  {stu.enrolled_course_ids?.length ?? 1} Active
                </td>
                <td className="px-5 py-4">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold capitalize text-emerald-700">
                    {stu.status}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <button
                    type="button"
                    onClick={() =>
                      setMessageTarget(`${stu.first_name} ${stu.last_name}`)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-border px-2.5 py-1 text-xs font-semibold text-brand-primary hover:border-brand-primary"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Message
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {messageTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSendMessage}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-cardHover"
          >
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <h2 className="font-display text-lg font-bold text-brand-dark">
                Message {messageTarget}
              </h2>
              <button
                type="button"
                onClick={() => setMessageTarget(null)}
                className="rounded-lg p-1 text-brand-muted hover:bg-brand-light"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold">Subject</label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Feedback or Mentorship Check-in"
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Message</label>
                <textarea
                  required
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write guidance or feedback for this student..."
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMessageTarget(null)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const InstructorSubmissionsGradingPage: React.FC<{
  mode: 'submissions' | 'grading';
}> = ({ mode }) => {
  const { submissions, gradeSubmission } = usePlatform();
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [scoreMap, setScoreMap] = useState<Record<string, number>>({});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          {mode === 'grading'
            ? 'Grade Student Assessments & Provide Feedback'
            : 'Student Submissions Queue'}
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Review student submissions, adjust AI-suggested scores, and deliver
          personalised feedback.
        </p>
      </div>

      <div className="space-y-4">
        {submissions.map((sub) => (
          <div
            key={sub.id}
            className="rounded-2xl border border-brand-border bg-white p-6 shadow-card"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-primary">
                  {sub.course_title}
                </span>
                <h2 className="mt-2 font-display text-lg font-bold text-brand-dark">
                  {sub.assignment_title}
                </h2>
                <p className="text-xs text-brand-muted">
                  Student: <strong>{sub.student_name}</strong> • Submitted{' '}
                  {sub.submitted_at}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  sub.status === 'graded'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {sub.status === 'graded'
                  ? `Graded: ${sub.score}/${sub.total_marks}`
                  : 'Pending Review'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-brand-dark">
                  Score (/{sub.total_marks})
                </label>
                <input
                  type="number"
                  min={0}
                  max={sub.total_marks}
                  value={
                    scoreMap[sub.id] ?? sub.score ?? sub.ai_suggested_score ?? 0
                  }
                  onChange={(e) =>
                    setScoreMap((prev) => ({
                      ...prev,
                      [sub.id]: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm font-bold"
                />
              </div>
              <div className="md:col-span-7">
                <label className="block text-xs font-semibold text-brand-dark">
                  Personalised Instructor Feedback
                </label>
                <input
                  value={feedbackMap[sub.id] ?? sub.ai_feedback ?? ''}
                  onChange={(e) =>
                    setFeedbackMap((prev) => ({
                      ...prev,
                      [sub.id]: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-end gap-2 md:col-span-2">
                <button
                  type="button"
                  onClick={() => {
                    const sc =
                      scoreMap[sub.id] ??
                      sub.score ??
                      sub.ai_suggested_score ??
                      80;
                    const fb =
                      feedbackMap[sub.id] ??
                      sub.ai_feedback ??
                      'Reviewed by instructor.';
                    gradeSubmission(sub.id, sc, fb);
                    toast.success(`Saved grade for ${sub.student_name}`);
                  }}
                  className="w-full rounded-xl bg-brand-primary py-2.5 text-xs font-bold text-white hover:bg-brand-primaryHover"
                >
                  Save Grade
                </button>
                {!USE_MOCK_API && mode === 'grading' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await gradingService.releaseGrade(sub.id).catch(() => undefined);
                      toast.success(`Released detailed review for ${sub.student_name}`);
                    }}
                    className="shrink-0 rounded-xl border border-brand-primary px-3 py-2.5 text-xs font-bold text-brand-primary hover:bg-brand-tint"
                  >
                    Release
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const InstructorQuestionBankPage: React.FC = () => {
  const { assignments, courses, customQuestions, addQuestionToBank } =
    usePlatform();
  const [modalOpen, setModalOpen] = useState(false);
  const [qCourse, setQCourse] = useState(courses[0]?.title ?? 'Python');
  const [qType, setQType] = useState<
    'multiple_choice' | 'true_false' | 'short_theory' | 'practical_programming' | 'debugging'
  >('multiple_choice');
  const [qPrompt, setQPrompt] = useState('');
  const [qAnswer, setQAnswer] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qMarks, setQMarks] = useState(15);

  const allQuestions = [
    ...customQuestions,
    ...assignments.flatMap((a) =>
      a.questions.map((q) => ({ ...q, course: a.course_title }))
    ),
  ];

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qPrompt.trim() || !qAnswer.trim()) return;
    addQuestionToBank({
      id: `qb-${Date.now()}`,
      course: qCourse,
      type: qType,
      topic: qCourse,
      prompt: qPrompt.trim(),
      marks: qMarks,
      options:
        qType === 'true_false'
          ? ['True', 'False']
          : qType === 'multiple_choice'
          ? [qAnswer.trim(), 'Option B', 'Option C', 'Option D']
          : undefined,
      language:
        qType === 'practical_programming' || qType === 'debugging'
          ? 'python'
          : undefined,
      starter_code:
        qType === 'practical_programming' || qType === 'debugging'
          ? `# ${qCourse} task\n`
          : undefined,
      expected_answer: qAnswer.trim(),
      explanation:
        qExplanation.trim() || 'Verified against course rubric.',
    });
    toast.success(`Added question to ${qCourse} Question Bank!`);
    setQPrompt('');
    setQAnswer('');
    setQExplanation('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Question Bank ({allQuestions.length})
          </h1>
          <p className="text-sm text-brand-muted">
            Central repository of objective, theory, debugging, and Monaco coding
            questions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-primaryHover"
        >
          <Plus className="h-4 w-4" />
          Add Question
        </button>
      </div>

      <div className="space-y-3">
        {allQuestions.map((q) => (
          <div
            key={q.id}
            className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-brand-primary">
                <Database className="h-3.5 w-3.5" />
                {q.course} • {q.type.replace(/_/g, ' ').toUpperCase()}
              </span>
              <div className="flex items-center gap-2">
                {!USE_MOCK_API && (
                  <button
                    type="button"
                    onClick={async () => {
                      await assessmentService.approveQuestions([q.id]).catch(() => undefined);
                      toast.success('Approved question for assignments and exams.');
                    }}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                  >
                    Approve
                  </button>
                )}
                <span className="font-semibold text-brand-muted">
                  {q.marks} Marks
                </span>
              </div>
            </div>
            <p className="mt-2 text-sm font-semibold text-brand-dark">
              {q.prompt}
            </p>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveQuestion}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-cardHover"
          >
            <h2 className="font-display text-lg font-bold text-brand-dark">
              Add Question to Bank
            </h2>
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold">Course</label>
                  <select
                    value={qCourse}
                    onChange={(e) => setQCourse(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-xs"
                  >
                    {courses.slice(0, 20).map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">Type</label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as typeof qType)}
                    className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-xs"
                  >
                    <option value="multiple_choice">Multiple Choice</option>
                    <option value="true_false">True / False</option>
                    <option value="short_theory">Short Theory</option>
                    <option value="practical_programming">Practical Coding</option>
                    <option value="debugging">Debugging</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">Marks</label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={qMarks}
                    onChange={(e) => setQMarks(Number(e.target.value) || 10)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">Question Prompt</label>
                <textarea
                  required
                  rows={3}
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Enter question statement..."
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Expected Answer</label>
                <input
                  required
                  value={qAnswer}
                  onChange={(e) => setQAnswer(e.target.value)}
                  placeholder="Exact expected answer or rubric..."
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Explanation</label>
                <input
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Why this answer is correct..."
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white"
              >
                Save Question
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const InstructorCourseMaterialsPage: React.FC<{ section: string }> = ({
  section,
}) => {
  const { courses, customModules, addCustomModule } = usePlatform();
  const [selectedCourseId, setSelectedCourseId] = useState(
    courses[0]?.id ?? 'course-1'
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [modTitle, setModTitle] = useState('');
  const [lesTitle, setLesTitle] = useState('');
  const [lesSummary, setLesSummary] = useState('');

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) || courses[0];
  const displayedModules = [
    ...getModulesForCourse(activeCourse),
    ...customModules.filter((m) => m.course_id === activeCourse.id),
  ];

  const handleCreateModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modTitle.trim()) return;
    const modId = `mod-${Date.now()}`;
    addCustomModule({
      id: modId,
      course_id: activeCourse.id,
      title: modTitle.trim(),
      order: displayedModules.length + 1,
      lessons: [
        {
          id: `les-${Date.now()}`,
          module_id: modId,
          title: lesTitle.trim() || `${activeCourse.title} Practical Lesson`,
          duration: '30 mins',
          video_placeholder_title: `HD Lesson — ${lesTitle.trim() || modTitle}`,
          summary:
            lesSummary.trim() ||
            `Hands-on lesson covering ${modTitle.trim()} in ${activeCourse.title}.`,
          content_blocks: [
            {
              heading: 'Lesson Overview',
              body:
                lesSummary.trim() ||
                `Complete this guided module for ${activeCourse.title}.`,
            },
          ],
          resources: [],
          completed: false,
        },
      ],
    });
    toast.success(`Added module to ${activeCourse.title}!`);
    setModTitle('');
    setLesTitle('');
    setLesSummary('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            {section}
          </h1>
          <p className="text-sm text-brand-muted">
            Manage curriculum modules, lessons, and downloadable study kits per
            course.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold text-brand-dark"
          >
            {courses.slice(0, 15).map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-primaryHover"
          >
            <Plus className="h-4 w-4" />
            Add Module / Lesson
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {displayedModules.map((m) => (
          <div
            key={m.id}
            className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
          >
            <h2 className="font-display text-base font-bold text-brand-dark">
              {m.title}
            </h2>
            <p className="mt-1 text-xs text-brand-muted">
              {m.lessons.length} Lesson(s) • Course: {activeCourse.title}
            </p>
            <ul className="mt-3 space-y-1 text-xs text-brand-ink">
              {m.lessons.map((l) => (
                <li key={l.id}>• {l.title}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateModule}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-cardHover"
          >
            <h2 className="font-display text-lg font-bold text-brand-dark">
              Add Module to {activeCourse.title}
            </h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold">Module Title</label>
                <input
                  required
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                  placeholder="e.g. Module 3: API Security & Testing"
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">
                  Initial Lesson Title
                </label>
                <input
                  value={lesTitle}
                  onChange={(e) => setLesTitle(e.target.value)}
                  placeholder="e.g. JWT Authentication Patterns"
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Lesson Summary</label>
                <textarea
                  rows={3}
                  value={lesSummary}
                  onChange={(e) => setLesSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white"
              >
                Save Module
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
