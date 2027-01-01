import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Play,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CodeBlock } from '@/components/common/CodeBlock';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import { courseService } from '@/services/endpoints';
import { CourseModule, Lesson } from '@/types';
import {
  downloadStudyResource,
  getMergedModulesForCourse,
} from '@/utils/studyDownloads';

export const StudentLessonPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { courses, enrollments, customModules, toggleLessonComplete } =
    usePlatform();
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [liveModules, setLiveModules] = useState<CourseModule[] | null>(null);
  const [liveLessonDetail, setLiveLessonDetail] = useState<Partial<Lesson> | null>(null);

  const enrolledCourses = courses.filter((c) =>
    enrollments.some((e) => e.course_id === c.id)
  );
  const fallbackCourse = enrolledCourses[0] || courses[0];

  const paramCourseId = searchParams.get('course');
  const activeCourse =
    enrolledCourses.find((c) => c.id === paramCourseId) ||
    courses.find((c) => c.id === paramCourseId) ||
    fallbackCourse;

  useEffect(() => {
    if (USE_MOCK_API || !activeCourse?.id) return;
    let active = true;
    courseService
      .getCourseCurriculum(activeCourse.id)
      .then((mods) => {
        if (active && mods.length > 0) setLiveModules(mods);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [activeCourse?.id]);

  const modules =
    liveModules && liveModules.length > 0
      ? liveModules
      : getMergedModulesForCourse(activeCourse, customModules);
  const allLessons = modules.flatMap((m) => m.lessons);

  const paramLessonId = searchParams.get('lesson');
  const [activeLessonId, setActiveLessonId] = useState(
    paramLessonId || allLessons[0]?.id || ''
  );

  useEffect(() => {
    if (!allLessons.some((l) => l.id === activeLessonId) && allLessons[0]) {
      setActiveLessonId(allLessons[0].id);
    }
  }, [activeCourse.id, allLessons, activeLessonId]);

  const activeEnrollment = enrollments.find(
    (e) => e.course_id === activeCourse.id
  );

  const currentIdx = Math.max(
    0,
    allLessons.findIndex((l) => l.id === activeLessonId)
  );
  const baseLesson = allLessons[currentIdx] || allLessons[0];
  const activeLesson = baseLesson && liveLessonDetail?.id === baseLesson.id
    ? { ...baseLesson, ...liveLessonDetail }
    : baseLesson;
  const isCompleted = activeLesson
    ? activeEnrollment?.completed_lesson_ids.includes(activeLesson.id)
    : false;

  useEffect(() => {
    if (USE_MOCK_API || !baseLesson?.id) return;
    let active = true;
    courseService
      .getLessonDetail(baseLesson.id)
      .then((raw) => {
        if (!active || !raw) return;
        const codeExamples = Array.isArray(raw.code_examples)
          ? (raw.code_examples as Array<Record<string, unknown>>)
          : [];
        const blocks: Lesson['content_blocks'] = [];
        if (raw.text_content) {
          blocks.push({
            heading: String(raw.title ?? baseLesson.title),
            body: String(raw.text_content),
          });
        }
        codeExamples.forEach((ex, i) => {
          blocks.push({
            heading: String(ex.title ?? `Code Example ${i + 1}`),
            body: String(ex.explanation ?? ''),
            code: {
              language: String(ex.language ?? activeCourse.default_language ?? 'python'),
              snippet: String(ex.code ?? ''),
            },
          });
        });
        setLiveLessonDetail({
          id: String(raw.id ?? baseLesson.id),
          summary: String(raw.description ?? baseLesson.summary),
          content_blocks: blocks.length > 0 ? blocks : baseLesson.content_blocks,
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [baseLesson?.id, activeCourse.default_language]);

  const handleCourseChange = (newCourseId: string) => {
    const nextCourse = courses.find((c) => c.id === newCourseId);
    if (!nextCourse) return;
    const nextLessons = getMergedModulesForCourse(
      nextCourse,
      customModules
    ).flatMap((m) => m.lessons);
    setSearchParams({ course: newCourseId });
    if (nextLessons[0]) setActiveLessonId(nextLessons[0].id);
  };

  const handleToggleComplete = () => {
    if (!activeLesson) return;
    toggleLessonComplete(activeCourse.id, activeLesson.id);
    toast.success(
      isCompleted
        ? 'Lesson marked as incomplete'
        : `Completed: ${activeLesson.title}`
    );
  };

  if (!activeLesson) {
    return (
      <div className="rounded-2xl border border-brand-border bg-white p-8 text-center shadow-card">
        <p className="font-display text-lg font-bold text-brand-dark">
          No lessons published yet for {activeCourse.title}.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Course Sidebar: Course Switcher + Modules & Topics */}
      <aside className="rounded-2xl border border-brand-border bg-white p-4 shadow-card lg:col-span-4 xl:col-span-3">
        <div className="border-b border-brand-border pb-3">
          <label className="text-[11px] font-bold uppercase tracking-wider text-brand-secondary">
            Active Enrolled Course
          </label>
          <select
            value={activeCourse.id}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-brand-border bg-brand-light/60 px-3 py-2 text-xs font-bold text-brand-dark focus:border-brand-primary focus:outline-none"
          >
            {(enrolledCourses.length > 0 ? enrolledCourses : courses.slice(0, 5)).map(
              (c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              )
            )}
          </select>
        </div>

        <div className="mt-4 space-y-5">
          {modules.map((mod) => (
            <div key={mod.id}>
              <p className="text-xs font-bold text-brand-primary">{mod.title}</p>
              <div className="mt-2 space-y-1.5">
                {mod.lessons.map((les) => {
                  const done = activeEnrollment?.completed_lesson_ids.includes(
                    les.id
                  );
                  const active = les.id === activeLesson.id;
                  return (
                    <button
                      key={les.id}
                      type="button"
                      onClick={() => setActiveLessonId(les.id)}
                      className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition ${
                        active
                          ? 'bg-brand-primary text-white shadow-sm'
                          : 'bg-brand-light/50 text-brand-ink hover:bg-brand-tint'
                      }`}
                    >
                      <span className="font-medium leading-snug">
                        {les.title}
                      </span>
                      {done && (
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-brand-accent' : 'text-emerald-600'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Lesson Content */}
      <div className="space-y-6 lg:col-span-8 xl:col-span-9">
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-brand-secondary">
                {activeCourse.title} • Lesson {currentIdx + 1} of{' '}
                {allLessons.length} • {activeLesson.duration}
              </span>
              <h1 className="mt-1 font-display text-2xl font-extrabold text-brand-dark">
                {activeLesson.title}
              </h1>
            </div>

            <button
              type="button"
              onClick={handleToggleComplete}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                isCompleted
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'bg-brand-primary text-white hover:bg-brand-primaryHover'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isCompleted ? 'Completed' : 'Mark as Completed'}
            </button>
          </div>

          {/* Interactive Lesson Session Player */}
          <div className="mt-6 flex aspect-video flex-col items-center justify-center rounded-2xl border border-brand-border bg-gradient-to-br from-brand-dark to-[#0d2d57] p-6 text-center text-white">
            <button
              type="button"
              onClick={() => setVideoModalOpen(true)}
              aria-label="Open Lesson Session Preview"
              className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-secondary text-white shadow-soft transition hover:scale-105 hover:bg-brand-accent hover:text-brand-dark"
            >
              <Play className="ml-1 h-7 w-7 fill-current" />
            </button>
            <p className="mt-4 font-display text-base font-bold sm:text-lg">
              {activeLesson.video_placeholder_title}
            </p>
            <p className="mt-1 text-xs text-sky-200">
              Guided Lesson Session • {activeLesson.duration} • Click Play for Agenda & Notes
            </p>
          </div>

          {/* Written Explanations & Code Examples */}
          <div className="mt-7 space-y-6">
            <p className="rounded-xl border border-brand-border bg-brand-light/70 p-4 text-sm leading-relaxed text-brand-ink">
              {activeLesson.summary}
            </p>

            {activeLesson.content_blocks.map((block) => (
              <div key={block.heading} className="space-y-3">
                <h2 className="font-display text-lg font-bold text-brand-dark">
                  {block.heading}
                </h2>
                <p className="text-sm leading-relaxed text-brand-muted">
                  {block.body}
                </p>
                {block.code && (
                  <CodeBlock
                    code={block.code.snippet}
                    language={block.code.language}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Downloadable Resources */}
          <div className="mt-8 border-t border-brand-border pt-6">
            <h3 className="font-display text-base font-bold text-brand-dark">
              Downloadable Lesson Resources
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeLesson.resources.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => {
                    const file = downloadStudyResource(
                      res,
                      activeCourse.title,
                      activeLesson.title,
                      activeLesson.summary
                    );
                    toast.success(`Downloaded ${file}`);
                  }}
                  className="flex items-center justify-between rounded-xl border border-brand-border bg-brand-light/40 p-3.5 text-left transition hover:border-brand-primary"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-brand-primary" />
                    <div>
                      <p className="text-xs font-bold text-brand-dark">
                        {res.title}
                      </p>
                      <p className="text-[11px] text-brand-muted">
                        {res.file_type} • {res.size}
                      </p>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-brand-secondary" />
                </button>
              ))}
            </div>
          </div>

          {/* Previous / Next Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-brand-border pt-5">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setActiveLessonId(allLessons[currentIdx - 1].id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border px-4 py-2.5 text-xs font-semibold text-brand-ink disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous Lesson
            </button>
            <button
              type="button"
              disabled={currentIdx === allLessons.length - 1}
              onClick={() => setActiveLessonId(allLessons[currentIdx + 1].id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Next Lesson
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Lesson Session Preview Modal */}
      {videoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-brand-border bg-white shadow-cardHover">
            <div className="flex items-center justify-between bg-brand-dark px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-brand-accent" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
                    {activeCourse.title} • {activeLesson.duration}
                  </p>
                  <h2 className="font-display text-sm font-bold sm:text-base">
                    {activeLesson.video_placeholder_title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Close Lesson Preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <p className="rounded-xl bg-brand-light p-4 text-sm leading-relaxed text-brand-ink">
                {activeLesson.summary}
              </p>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                  Session Breakdown
                </p>
                <ul className="mt-2 space-y-2">
                  {activeLesson.content_blocks.map((block, i) => (
                    <li
                      key={block.heading}
                      className="flex items-start gap-2.5 rounded-xl border border-brand-border p-3 text-xs"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-tint font-bold text-brand-primary">
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-bold text-brand-dark">
                          {block.heading}
                        </p>
                        <p className="mt-0.5 text-brand-muted">{block.body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-border pt-4">
                <span className="text-xs text-brand-muted">
                  Ready to connect Django/S3 CDN video stream URL via backend API.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    handleToggleComplete();
                    setVideoModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isCompleted ? 'Marked Completed' : 'Complete & Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
