import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  GraduationCap,
  Landmark,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { COURSES } from '@/data/courses';
import { usePlatform } from '@/context/PlatformContext';
import { useAuth } from '@/context/AuthContext';
import { AttendancePolicyCard } from '@/components/common/AttendancePolicyCard';
import { OnlineCheckoutButtons } from '@/components/common/OnlineCheckoutButtons';
import { CourseLevel } from '@/types';

export const CourseDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const {
    enrollInCourse,
    enrollments,
    tuitionReceipts,
    uploadCourseTuitionReceipt,
  } = usePlatform();
  const { isAuthenticated, user } = useAuth();

  const course = COURSES.find((c) => c.slug === slug);
  const [openModuleIdx, setOpenModuleIdx] = useState<number>(0);
  const [showTuitionBox, setShowTuitionBox] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<CourseLevel>(
    course?.level ?? 'Beginner'
  );
  const isEnrolled = Boolean(
    course && enrollments.some((e) => e.course_id === course.id)
  );
  const tuitionReceipt = course ? tuitionReceipts[course.id] : undefined;

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          Course Not Found
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          The requested course could not be located in the TECH565 catalog.
        </p>
        <Link
          to="/courses"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-primary px-6 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Courses
        </Link>
      </div>
    );
  }

  const relatedCourses = COURSES.filter(
    (c) => c.category === course.category && c.id !== course.id
  ).slice(0, 3);

  const handleEnrol = () => {
    if (isAuthenticated && user?.role === 'student') {
      enrollInCourse(course.id, selectedLevel);
      toast.success(
        `Enrolled in ${course.title} (${selectedLevel})! Opening your course workspace.`
      );
      navigate(`/student/courses/${course.id}`);
      return;
    }
    enrollInCourse(course.id, selectedLevel);
    toast.success(
      `Selected ${course.title} (${selectedLevel}) — complete your registration below.`
    );
    navigate(
      `/register?course=${encodeURIComponent(course.id)}&level=${encodeURIComponent(selectedLevel)}`
    );
  };

  return (
    <div className="bg-white pb-20">
      {/* Top Course Banner */}
      <section className="border-b border-brand-border bg-brand-light/70 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Courses
          </Link>

          <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Course Summary */}
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-primary">
                  {course.category}
                </span>
                <span className="rounded-full border border-brand-border bg-white px-3 py-1 text-xs font-semibold text-brand-dark">
                  {course.level} Level
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
                {course.title}
              </h1>

              <p className="mt-4 max-w-3xl text-base leading-relaxed text-brand-muted">
                {course.overview}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-6 text-xs font-semibold text-brand-ink sm:text-sm">
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-brand-secondary" />
                  {course.duration}
                </span>
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-brand-secondary" />
                  {course.total_lessons} Structured Lessons
                </span>
                <span className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-brand-secondary" />
                  1-on-1 Mentorship Included
                </span>
              </div>
            </div>

            {/* Pricing & Enrolment Card */}
            <div className="lg:col-span-4">
              <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-cardHover">
                <img
                  src={course.image_url}
                  alt={course.title}
                  className="h-44 w-full object-cover"
                />
                <div className="p-6">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                    Course Tuition Fee
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-extrabold text-brand-primary">
                      {course.price}
                    </span>
                    <span className="text-xs text-brand-muted">
                      / Full Program
                    </span>
                  </div>

                  {/* Select Enrollment Level */}
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-brand-dark">
                      Select Your Enrollment Level
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {(
                        ['Beginner', 'Intermediate', 'Advanced'] as CourseLevel[]
                      ).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setSelectedLevel(lvl)}
                          className={`rounded-xl border py-2 text-xs font-bold transition ${
                            selectedLevel === lvl
                              ? 'border-brand-primary bg-brand-tint text-brand-primary'
                              : 'border-brand-border bg-white text-brand-muted hover:border-brand-secondary'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleEnrol}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-primaryHover"
                  >
                    <span>
                      {isAuthenticated && user?.role === 'student' && isEnrolled
                        ? 'Continue in Student Portal'
                        : 'Enrol Now'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <Link
                    to="/student"
                    className="mt-2.5 block w-full rounded-xl border border-brand-border py-2.5 text-center text-xs font-semibold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
                  >
                    Preview Student Learning Portal
                  </Link>

                  <button
                    type="button"
                    onClick={() => setShowTuitionBox((s) => !s)}
                    className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-light py-2.5 text-xs font-bold text-brand-primary transition hover:bg-brand-tint"
                  >
                    <Landmark className="h-3.5 w-3.5" />
                    Pay Tuition via Moniepoint
                  </button>

                  {showTuitionBox && (
                    <div className="mt-3 rounded-xl border border-brand-border bg-brand-light/70 p-3.5 text-xs">
                      <p className="font-bold text-brand-dark">
                        Moniepoint &bull; 8103273004
                      </p>
                      <p className="text-brand-muted">
                        Account Name: TECH565SPHERESKILLS
                      </p>
                      {tuitionReceipt ? (
                        <p
                          className={`mt-2 font-semibold ${
                            tuitionReceipt.status === 'approved'
                              ? 'text-emerald-700'
                              : tuitionReceipt.status === 'rejected'
                              ? 'text-rose-700'
                              : 'text-amber-800'
                          }`}
                        >
                          Status:{' '}
                          {tuitionReceipt.status.replace(/_/g, ' ')} (
                          {tuitionReceipt.filename})
                        </p>
                      ) : (
                        <label className="mt-2.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-brand-secondary bg-white py-2 font-semibold text-brand-primary">
                          <Upload className="h-3.5 w-3.5" />
                          Upload Transfer Receipt
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              uploadCourseTuitionReceipt(
                                course.id,
                                file.name,
                                course.title,
                                file
                              );
                              toast.info(
                                `Receipt "${file.name}" submitted for Admin verification.`
                              );
                            }}
                          />
                        </label>
                      )}
                      <OnlineCheckoutButtons
                        courseId={course.id}
                        purpose="course"
                        label="Or Pay Tuition Online"
                      />
                    </div>
                  )}

                  <div className="mt-5 space-y-2 border-t border-brand-border pt-4 text-xs text-brand-muted">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
                      <span>Practical projects & coding labs</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
                      <span>AI-assisted timed assessments</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-brand-secondary" />
                      <span>Verifiable TECH565 Certificate</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Course Details & Structured Curriculum */}
      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Curriculum Accordion */}
          <div className="lg:col-span-8">
            <h2 className="font-display text-2xl font-extrabold text-brand-dark">
              Course Curriculum
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              {course.curriculum.length} structured modules leading from core
              concepts to capstone certification.
            </p>

            <div className="mt-6 space-y-3.5">
              {course.curriculum.map((mod, idx) => {
                const isOpen = openModuleIdx === idx;
                return (
                  <div
                    key={mod.module}
                    className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-card"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenModuleIdx(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-brand-light/60"
                    >
                      <div>
                        <p className="font-display text-base font-bold text-brand-dark">
                          {mod.module}
                        </p>
                        <p className="mt-0.5 text-xs text-brand-secondary">
                          {mod.duration} &bull; {mod.topics.length} Topics
                        </p>
                      </div>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-brand-muted transition-transform ${
                          isOpen ? 'rotate-180 text-brand-primary' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="border-t border-brand-border bg-brand-light/40 px-5 py-4">
                        <ul className="space-y-2.5">
                          {mod.topics.map((topic) => (
                            <li
                              key={topic}
                              className="flex items-center gap-2.5 text-sm text-brand-ink"
                            >
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-secondary" />
                              <span>{topic}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Sidebar: Key Topics, Instructor & Certification */}
          <div className="space-y-6 lg:col-span-4">
            <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
              <h3 className="font-display text-base font-bold text-brand-dark">
                Core Skills You Will Master
              </h3>
              <div className="mt-4 space-y-2.5">
                {course.topics.map((topic) => (
                  <div
                    key={topic}
                    className="flex items-center gap-2.5 rounded-xl bg-brand-light/70 px-3.5 py-2.5 text-xs font-semibold text-brand-ink"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-primary" />
                    <span>{topic}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-brand-dark">
                <GraduationCap className="h-5 w-5 text-brand-primary" />
                Lead Instruction
              </h3>
              <p className="mt-3 text-sm font-bold text-brand-dark">
                Oludare Micheal &amp; {course.instructor_name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                {course.instructor_title} — guided by TECH565 SPHERE SKILLS
                faculty with 15+ years of real-world full-stack engineering
                leadership.
              </p>
            </div>

            <div className="rounded-2xl border border-brand-border bg-brand-light/60 p-6">
              <div className="flex items-center gap-2 text-brand-primary">
                <ShieldCheck className="h-5 w-5" />
                <h3 className="font-display text-sm font-bold">
                  Certificate Eligibility
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-brand-muted">
                Certificates are issued after completing course lessons, passing
                the final examination, and completing Moniepoint payment
                verification.
              </p>
            </div>

            <AttendancePolicyCard
              duration={course.duration}
              price={course.price}
              variant="compact"
            />
          </div>
        </div>

        {/* Official Attendance & Timetable Policy */}
        <div className="mt-12">
          <AttendancePolicyCard
            duration={course.duration}
            price={course.price}
            variant="full"
          />
        </div>

        {/* Related Courses */}
        {relatedCourses.length > 0 && (
          <div className="mt-14 border-t border-brand-border pt-10">
            <h2 className="font-display text-xl font-extrabold text-brand-dark">
              Related Courses in {course.category}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
              {relatedCourses.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/courses/${rel.slug}`}
                  className="rounded-2xl border border-brand-border bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-primary"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-brand-secondary">
                      {rel.level}
                    </span>
                    <span className="font-bold text-brand-primary">
                      {rel.price}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-brand-dark">
                    {rel.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-brand-muted">
                    {rel.short_description}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
