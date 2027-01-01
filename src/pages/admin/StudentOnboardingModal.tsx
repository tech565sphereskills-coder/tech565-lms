import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  GraduationCap,
  Mail,
  Plus,
  Printer,
  Save,
  Send,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  adminUserService,
  assessmentService,
  courseService,
  enrollmentService,
  notificationService,
} from '@/services/endpoints';
import {
  Assignment,
  CertificateRecord,
  Course,
  CourseLevel,
  Enrollment,
  FinalExam,
  User,
} from '@/types';

type HubTab =
  | 'profile'
  | 'courses'
  | 'materials'
  | 'assignments'
  | 'exams'
  | 'progress'
  | 'certificates'
  | 'send';

interface StudentOnboardingModalProps {
  student: User;
  courses: Course[];
  enrollments: Enrollment[];
  assignments: Assignment[];
  exams: FinalExam[];
  certificates: CertificateRecord[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onToggleStatus: (id: string, role: 'student' | 'instructor') => void;
}

export const StudentOnboardingModal: React.FC<StudentOnboardingModalProps> = ({
  student,
  courses,
  enrollments,
  assignments,
  exams,
  certificates,
  onClose,
  onRefresh,
  onToggleStatus,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('profile');

  // Profile tab state
  const [firstName, setFirstName] = useState(student.first_name);
  const [lastName, setLastName] = useState(student.last_name);
  const [phone, setPhone] = useState(student.phone_number ?? '');
  const [skillLevel, setSkillLevel] = useState<CourseLevel>(
    student.skill_level ?? 'Beginner'
  );
  const [learningPref, setLearningPref] = useState<
    NonNullable<User['learning_preference']>
  >(student.learning_preference ?? 'One-on-One Mentorship');
  const [savingProfile, setSavingProfile] = useState(false);

  // Courses tab state
  const studentEnrollments = enrollments.filter((e) => e.student_id === student.id);
  const enrolledCourseIds = new Set(studentEnrollments.map((e) => e.course_id));
  const [enrollCourseId, setEnrollCourseId] = useState<string>(
    courses.find((c) => !enrolledCourseIds.has(c.id))?.id ?? courses[0]?.id ?? ''
  );
  const [enrollLevel, setEnrollLevel] = useState<CourseLevel>(
    student.skill_level ?? 'Beginner'
  );
  const [enrolling, setEnrolling] = useState(false);

  // Assignments tab state
  const relevantAssignments = assignments.filter((a) =>
    enrolledCourseIds.has(a.course_id)
  );
  const [localAssignments, setLocalAssignments] = useState<
    Array<{ id: string; title: string; course_id: string; duration: number; total_marks: number }>
  >([]);
  const [asgCourseId, setAsgCourseId] = useState<string>(
    studentEnrollments[0]?.course_id ?? courses[0]?.id ?? ''
  );
  const [asgTitle, setAsgTitle] = useState('');
  const [asgTopic, setAsgTopic] = useState('Module 1 Practice');
  const [asgDifficulty, setAsgDifficulty] = useState<CourseLevel>('Beginner');
  const [asgDuration, setAsgDuration] = useState(45);
  const [asgMarks, setAsgMarks] = useState(100);
  const [asgDeadline, setAsgDeadline] = useState('');
  const [asgInstructions, setAsgInstructions] = useState(
    'Complete all questions and submit your solution before the deadline via your Student Dashboard.'
  );
  const [creatingAsg, setCreatingAsg] = useState(false);

  // Materials upload tab state
  const [matCourseId, setMatCourseId] = useState<string>(
    studentEnrollments[0]?.course_id ?? courses[0]?.id ?? ''
  );
  const [matLessons, setMatLessons] = useState<Array<{ id: string; title: string }>>([]);
  const [matLessonId, setMatLessonId] = useState('');
  const [matTitle, setMatTitle] = useState('');
  const [matType, setMatType] = useState('pdf');
  const [matFile, setMatFile] = useState<File | null>(null);
  const [matUrl, setMatUrl] = useState('');
  const [uploadingMat, setUploadingMat] = useState(false);

  useEffect(() => {
    if (activeTab !== 'materials' || !matCourseId) return;
    let active = true;
    courseService
      .listLessonsByCourse(matCourseId)
      .then((items) => {
        if (!active) return;
        setMatLessons(items);
        setMatLessonId(items[0]?.id ?? '');
      })
      .catch(() => {
        if (active) setMatLessons([]);
      });
    return () => {
      active = false;
    };
  }, [activeTab, matCourseId]);

  const handleUploadMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matLessonId || !matTitle.trim()) {
      toast.error('Select a lesson and enter a material title.');
      return;
    }
    if (!matFile && !matUrl.trim()) {
      toast.error('Attach a file or provide an external resource URL.');
      return;
    }
    setUploadingMat(true);
    try {
      await courseService.uploadLearningMaterial({
        lesson: matLessonId,
        title: matTitle.trim(),
        file_type: matType,
        file: matFile,
        external_url: matUrl.trim() || undefined,
      });
      setMatTitle('');
      setMatFile(null);
      setMatUrl('');
      toast.success('Learning material uploaded! Students in this course can now access it.');
    } catch {
      toast.error('Could not upload learning material. Check file type and size (max 25 MB).');
    } finally {
      setUploadingMat(false);
    }
  };

  // Exams tab state
  const studentExams = exams.filter((ex) => enrolledCourseIds.has(ex.course_id));
  const [examCourseId, setExamCourseId] = useState<string>(
    studentEnrollments[0]?.course_id ?? courses[0]?.id ?? ''
  );
  const [examTitle, setExamTitle] = useState('');
  const [examQuestions, setExamQuestions] = useState(20);
  const [examDuration, setExamDuration] = useState(60);
  const [examPassMark, setExamPassMark] = useState(60);
  const [creatingExam, setCreatingExam] = useState(false);

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !examCourseId) return;
    setCreatingExam(true);
    try {
      await assessmentService.createStaffExam({
        course: examCourseId,
        title: examTitle.trim(),
        total_questions: Number(examQuestions) || 20,
        duration_minutes: Number(examDuration) || 60,
        pass_mark_percentage: Number(examPassMark) || 60,
        publication_status: 'published',
      });
      setExamTitle('');
      await onRefresh();
      toast.success('Final examination created & published!');
    } catch {
      toast.error('Could not create examination. Check course and details.');
    } finally {
      setCreatingExam(false);
    }
  };

  // Certificates tab state
  const studentCertificates = certificates.filter(
    (c) => c.student_email.toLowerCase() === student.email.toLowerCase()
  );
  const [notifyingCert, setNotifyingCert] = useState(false);

  const handleNotifyCertificate = async (certName: string) => {
    setNotifyingCert(true);
    try {
      await notificationService.sendToUser({
        recipient_id: student.id,
        title: `Certificate Update — ${certName}`,
        message: `Hello ${student.first_name}, your certificate for ${certName} has an update! Please sign in to your Student Dashboard under Certificates to view or download your verified certificate.`,
        notification_type: 'certificate',
        send_email: true,
      });
      toast.success(`Sent certificate notification & email to ${student.first_name}.`);
    } catch {
      toast.error('Could not send certificate notification.');
    } finally {
      setNotifyingCert(false);
    }
  };

  // Send Pack tab state
  const defaultCourse =
    courses.find((c) => c.id === studentEnrollments[0]?.course_id) ?? courses[0];
  const [packCourseId, setPackCourseId] = useState<string>(defaultCourse?.id ?? '');
  const [startDate, setStartDate] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [extraNotes, setExtraNotes] = useState('');
  const [sendSubject, setSendSubject] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const [sendAlsoEmail, setSendAlsoEmail] = useState(true);
  const [sendingPack, setSendingPack] = useState(false);

  const buildOnboardingPack = (
    course?: Course,
    opts?: { startDate?: string; meetingLink?: string; extraNotes?: string }
  ) => {
    const courseAssignments = course
      ? [
          ...assignments.filter((a) => a.course_id === course.id).map((a) => ({
            title: a.title,
            duration: a.duration_minutes,
            marks: a.total_marks,
          })),
          ...localAssignments
            .filter((a) => a.course_id === course.id)
            .map((a) => ({ title: a.title, duration: a.duration, marks: a.total_marks })),
        ]
      : [];

    const lines = [
      `Hello ${firstName} ${lastName},`,
      '',
      'Welcome to TECH565 SPHERE SKILLS! Here is your complete onboarding package to get started:',
      '',
      '--- STUDENT DETAILS ---',
      `Name: ${firstName} ${lastName}`,
      `Email: ${student.email}`,
      `Phone: ${phone || 'Not provided'}`,
      `Skill Level: ${skillLevel}`,
      `Learning Mode: ${learningPref}`,
      `Account Status: ${student.status === 'pending' ? 'Pending Approval' : student.status.toUpperCase()}`,
    ];

    if (opts?.startDate || opts?.meetingLink) {
      lines.push('', '--- SCHEDULE & ACCESS ---');
      if (opts.startDate) lines.push(`Start Date / Schedule: ${opts.startDate}`);
      if (opts.meetingLink) lines.push(`Live Session / Portal Link: ${opts.meetingLink}`);
    }

    if (course) {
      lines.push(
        '',
        '--- ASSIGNED COURSE & CURRICULUM ---',
        `Course: ${course.title}`,
        `Level: ${course.level} | Duration: ${course.duration} | Tuition: ${course.price}`,
        ''
      );
      if (course.curriculum && course.curriculum.length > 0) {
        course.curriculum.forEach((mod, idx) => {
          lines.push(`Module ${idx + 1}: ${mod.module}${mod.duration ? ` (${mod.duration})` : ''}`);
          (mod.topics || []).forEach((t) => lines.push(`  - ${t}`));
        });
      } else {
        lines.push('Full curriculum modules are available inside your Student Dashboard.');
      }
    }

    if (courseAssignments.length > 0) {
      lines.push('', '--- ASSIGNMENTS TO START ---');
      courseAssignments.forEach((a, idx) => {
        lines.push(`${idx + 1}. ${a.title} (${a.duration} mins • ${a.marks} marks)`);
      });
    }

    if (opts?.extraNotes?.trim()) {
      lines.push('', '--- ADDITIONAL NOTES ---', opts.extraNotes.trim());
    }

    lines.push(
      '',
      'Next Step: Sign in at your Student Dashboard to access lessons, materials, and assignments.',
      '',
      'Best regards,',
      'TECH565 SPHERE SKILLS Admissions'
    );
    return lines.join('\n');
  };

  useEffect(() => {
    const course = courses.find((c) => c.id === packCourseId);
    setSendSubject(
      course
        ? `Welcome to TECH565 — Your ${course.title} Onboarding Pack`
        : 'Welcome to TECH565 — Your Onboarding Details'
    );
    setSendMessage(buildOnboardingPack(course, { startDate, meetingLink, extraNotes }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packCourseId, startDate, meetingLink, extraNotes, localAssignments.length]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await adminUserService.updateUser(student.id, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone_number: phone.trim(),
        skill_level: skillLevel,
        learning_preference: learningPref,
      });
      await onRefresh();
      toast.success(`Saved profile details for ${firstName}.`);
    } catch {
      toast.error('Could not update student profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleEnrollCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollCourseId) return;
    setEnrolling(true);
    try {
      await enrollmentService.enrollStudentByAdmin(student.id, enrollCourseId, enrollLevel);
      await onRefresh();
      setPackCourseId(enrollCourseId);
      setAsgCourseId(enrollCourseId);
      toast.success(`Enrolled ${student.first_name} in course.`);
    } catch {
      toast.error('Could not enroll student in this course.');
    } finally {
      setEnrolling(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim() || !asgCourseId) return;
    setCreatingAsg(true);
    try {
      const created = await assessmentService.createStaffAssignment({
        title: asgTitle.trim(),
        course: asgCourseId,
        topic_label: asgTopic.trim() || 'General',
        difficulty: asgDifficulty,
        duration_minutes: Number(asgDuration) || 45,
        total_marks: Number(asgMarks) || 100,
        instructions: asgInstructions.trim(),
        deadline: asgDeadline ? new Date(asgDeadline).toISOString() : undefined,
        publication_status: 'published',
      });
      setLocalAssignments((prev) => [
        {
          id: String(created.id ?? `local-${Date.now()}`),
          title: asgTitle.trim(),
          course_id: asgCourseId,
          duration: Number(asgDuration) || 45,
          total_marks: Number(asgMarks) || 100,
        },
        ...prev,
      ]);
      setAsgTitle('');
      setPackCourseId(asgCourseId);
      toast.success('Assignment created & added to the student onboarding pack.');
    } catch {
      toast.error('Could not create assignment. Make sure a valid course is selected.');
    } finally {
      setCreatingAsg(false);
    }
  };

  const handleSendPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendSubject.trim() || !sendMessage.trim()) return;
    setSendingPack(true);
    try {
      await notificationService.sendToUser({
        recipient_id: student.id,
        title: sendSubject.trim(),
        message: sendMessage.trim(),
        notification_type: 'enrollment',
        send_email: sendAlsoEmail,
      });
      toast.success(
        sendAlsoEmail
          ? `Onboarding pack sent to ${student.first_name} via notification & email.`
          : `Onboarding pack sent to ${student.first_name}'s Student Dashboard.`
      );
      onClose();
    } catch {
      toast.error('Could not send onboarding pack to this student.');
    } finally {
      setSendingPack(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-cardHover"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-brand-border bg-brand-light/40 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-extrabold text-brand-dark">
                {student.first_name} {student.last_name}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                  student.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700'
                    : student.status === 'pending'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {student.status === 'pending' ? 'Pending Approval' : student.status}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-brand-muted">
              {student.email}
              {student.phone_number ? ` • ${student.phone_number}` : ''} • Joined{' '}
              {student.joined_at}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-brand-muted hover:bg-white hover:text-brand-dark"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-brand-border bg-white px-6 pt-3">
          {(
            [
              { id: 'profile', label: 'Profile & Access', icon: UserIcon },
              {
                id: 'courses',
                label: `Courses (${studentEnrollments.length})`,
                icon: BookOpen,
              },
              {
                id: 'materials',
                label: 'Materials',
                icon: FileUp,
              },
              {
                id: 'assignments',
                label: `Assignments (${relevantAssignments.length + localAssignments.length})`,
                icon: ClipboardCheck,
              },
              {
                id: 'exams',
                label: `Exams (${studentExams.length})`,
                icon: GraduationCap,
              },
              {
                id: 'progress',
                label: 'Progress',
                icon: BarChart3,
              },
              {
                id: 'certificates',
                label: `Certs (${studentCertificates.length})`,
                icon: Award,
              },
              { id: 'send', label: 'Send Pack', icon: Mail },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'border-brand-primary text-brand-primary'
                    : 'border-transparent text-brand-muted hover:text-brand-dark'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {student.status === 'pending' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div>
                    <p className="text-xs font-bold text-amber-900">
                      This student is waiting for approval
                    </p>
                    <p className="text-xs text-amber-800">
                      They cannot log in until you accept their registration.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleStatus(student.id, 'student');
                      toast.success(
                        `Accepted ${student.first_name}! Now review and send their onboarding pack.`
                      );
                      setActiveTab('send');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Accept &amp; Send Pack
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-brand-dark">First Name</label>
                  <input
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-dark">Last Name</label>
                  <input
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-dark">Phone Number</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-dark">Skill Level</label>
                  <select
                    value={skillLevel}
                    onChange={(e) => setSkillLevel(e.target.value as CourseLevel)}
                    className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-brand-dark">
                    Learning Preference
                  </label>
                  <select
                    value={learningPref}
                    onChange={(e) =>
                      setLearningPref(
                        e.target.value as NonNullable<User['learning_preference']>
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="One-on-One Mentorship">One-on-One Mentorship</option>
                    <option value="Self-Paced">Self-Paced</option>
                    <option value="Hybrid Cohort">Hybrid Cohort</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingProfile ? 'Saving...' : 'Save Profile Details'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'courses' && (
            <div className="space-y-5">
              <form
                onSubmit={handleEnrollCourse}
                className="rounded-xl border border-brand-border bg-brand-light/40 p-4"
              >
                <p className="text-xs font-bold text-brand-dark">
                  Assign / Enroll Student in a Course
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <select
                    value={enrollCourseId}
                    onChange={(e) => setEnrollCourseId(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.level} • {c.duration})
                      </option>
                    ))}
                  </select>
                  <select
                    value={enrollLevel}
                    onChange={(e) => setEnrollLevel(e.target.value as CourseLevel)}
                    className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={enrolling}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {enrolling ? 'Enrolling...' : 'Enroll Student'}
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  Current Enrolled Courses
                </p>
                {studentEnrollments.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-brand-border p-4 text-center text-xs text-brand-muted">
                    Not enrolled in any course yet. Use the form above to assign one.
                  </p>
                ) : (
                  studentEnrollments.map((enr) => {
                    const course = courses.find((c) => c.id === enr.course_id);
                    return (
                      <div
                        key={enr.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border bg-white p-4"
                      >
                        <div>
                          <p className="text-sm font-bold text-brand-dark">
                            {course?.title ?? 'Course'}
                          </p>
                          <p className="text-xs text-brand-muted">
                            {enr.selected_level ?? course?.level ?? 'Beginner'} •{' '}
                            {course?.duration ?? ''} • Progress: {enr.progress_percentage}%
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (course) setPackCourseId(course.id);
                            setActiveTab('send');
                          }}
                          className="rounded-lg border border-brand-border px-3 py-1.5 text-xs font-semibold text-brand-primary hover:border-brand-primary"
                        >
                          Use in Onboarding Pack
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === 'materials' && (
            <form onSubmit={handleUploadMaterial} className="space-y-4">
              <div className="rounded-xl border border-brand-border bg-brand-light/40 p-4 space-y-3">
                <p className="text-xs font-bold text-brand-dark">
                  Upload Learning Material (PDF, Slides, ZIP, Code, or Link)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Course
                    </label>
                    <select
                      value={matCourseId}
                      onChange={(e) => setMatCourseId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Target Lesson
                    </label>
                    <select
                      value={matLessonId}
                      onChange={(e) => setMatLessonId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      {matLessons.length === 0 ? (
                        <option value="">No lessons found for this course</option>
                      ) : (
                        matLessons.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Material Title
                    </label>
                    <input
                      required
                      value={matTitle}
                      onChange={(e) => setMatTitle(e.target.value)}
                      placeholder="e.g., Week 1 Slides & Cheat Sheet"
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      File Type
                    </label>
                    <select
                      value={matType}
                      onChange={(e) => setMatType(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      <option value="pdf">PDF Document</option>
                      <option value="pptx">Slides (PPTX)</option>
                      <option value="docx">Word Document (DOCX)</option>
                      <option value="zip">Project Archive (ZIP)</option>
                      <option value="code">Code Sample</option>
                      <option value="link">External Link</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Upload File (optional if providing a link • max 25 MB)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.zip,.txt,.md,.py,.js,.ts,.pptx,.docx"
                      onChange={(e) => setMatFile(e.target.files?.[0] ?? null)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-brand-muted">
                      External URL (optional — e.g., Google Drive / YouTube / Docs)
                    </label>
                    <input
                      type="url"
                      value={matUrl}
                      onChange={(e) => setMatUrl(e.target.value)}
                      placeholder="https://..."
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={uploadingMat || !matLessonId}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    {uploadingMat ? 'Uploading...' : 'Upload Material'}
                  </button>
                </div>
              </div>
              <p className="text-xs text-brand-muted">
                Tip: Add or edit course modules and lessons anytime from{' '}
                <Link
                  to="/admin/curriculum"
                  onClick={onClose}
                  className="font-semibold text-brand-primary hover:underline"
                >
                  Curriculum Management
                </Link>{' '}
                or{' '}
                <Link
                  to="/admin/lessons"
                  onClick={onClose}
                  className="font-semibold text-brand-primary hover:underline"
                >
                  Lesson Management
                </Link>
                .
              </p>
            </form>
          )}

          {activeTab === 'exams' && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateExam}
                className="space-y-3 rounded-xl border border-brand-border bg-brand-light/40 p-4"
              >
                <p className="text-xs font-bold text-brand-dark">
                  Create &amp; Publish Final Examination
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Exam Title
                    </label>
                    <input
                      required
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      placeholder="e.g., Python Mastery Final Certification Exam"
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Course
                    </label>
                    <select
                      value={examCourseId}
                      onChange={(e) => setExamCourseId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Total Questions
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={examQuestions}
                      onChange={(e) => setExamQuestions(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Duration (mins)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={examDuration}
                      onChange={(e) => setExamDuration(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Pass Mark (%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={examPassMark}
                      onChange={(e) => setExamPassMark(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to="/admin/ai-generator"
                      onClick={onClose}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-primary/30 bg-brand-tint/60 px-3 py-1.5 text-[11px] font-bold text-brand-primary hover:bg-brand-tint"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Generate with AI
                    </Link>
                    <Link
                      to="/admin/question-bank"
                      onClick={onClose}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-white px-3 py-1.5 text-[11px] font-bold text-brand-dark hover:border-brand-primary"
                    >
                      Attach Questions
                    </Link>
                  </div>
                  <button
                    type="submit"
                    disabled={creatingExam}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {creatingExam ? 'Publishing...' : 'Publish Final Exam'}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  Exams for Enrolled Course(s)
                </p>
                {studentExams.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-brand-border p-4 text-center text-xs text-brand-muted">
                    No exams assigned yet. Create one above to unlock final assessment.
                  </p>
                ) : (
                  studentExams.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between rounded-xl border border-brand-border bg-white p-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-brand-dark">{ex.title}</p>
                        <p className="text-xs text-brand-muted">
                          {ex.total_questions} questions • {ex.duration_minutes} mins • Pass:{' '}
                          {ex.pass_mark}%
                        </p>
                      </div>
                      <span className="rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-bold text-brand-primary">
                        {ex.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'progress' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-brand-dark">
                    Student Progress Report
                  </h3>
                  <p className="text-xs text-brand-muted">
                    {student.first_name} {student.last_name} • {student.email} •{' '}
                    {student.skill_level ?? 'Beginner'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-bold text-brand-dark hover:border-brand-primary"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Report
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-brand-border bg-brand-light/40 p-3.5">
                  <p className="text-[11px] font-semibold text-brand-muted">Courses</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-brand-dark">
                    {studentEnrollments.length}
                  </p>
                </div>
                <div className="rounded-xl border border-brand-border bg-brand-light/40 p-3.5">
                  <p className="text-[11px] font-semibold text-brand-muted">Lessons Done</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-brand-dark">
                    {studentEnrollments.reduce((s, e) => s + e.completed_lesson_ids.length, 0)}
                  </p>
                </div>
                <div className="rounded-xl border border-brand-border bg-brand-light/40 p-3.5">
                  <p className="text-[11px] font-semibold text-brand-muted">Avg Progress</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-brand-primary">
                    {studentEnrollments.length
                      ? Math.round(
                          studentEnrollments.reduce((s, e) => s + e.progress_percentage, 0) /
                            studentEnrollments.length
                        )
                      : 0}
                    %
                  </p>
                </div>
                <div className="rounded-xl border border-brand-border bg-brand-light/40 p-3.5">
                  <p className="text-[11px] font-semibold text-brand-muted">Certificates</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-emerald-700">
                    {studentCertificates.filter((c) => c.payment_status === 'approved').length}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  Course Completion Breakdown
                </p>
                {studentEnrollments.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-brand-border p-4 text-center text-xs text-brand-muted">
                    No enrolled courses yet.
                  </p>
                ) : (
                  studentEnrollments.map((enr) => {
                    const course = courses.find((c) => c.id === enr.course_id);
                    return (
                      <div
                        key={enr.id}
                        className="rounded-xl border border-brand-border bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-brand-dark">
                            {course?.title ?? 'Course'}
                          </span>
                          <span className="font-bold text-brand-primary">
                            {enr.progress_percentage}% ({enr.completed_topics}/{enr.total_topics})
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-brand-light">
                          <div
                            className="h-full rounded-full bg-brand-primary transition-all"
                            style={{ width: `${Math.min(100, enr.progress_percentage)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  Assignments &amp; Exams Summary
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-brand-border bg-white p-3.5 text-xs">
                    <p className="font-bold text-brand-dark">Assignments Linked</p>
                    <p className="mt-1 text-brand-muted">
                      {relevantAssignments.length + localAssignments.length} total assigned across
                      enrolled course(s)
                    </p>
                  </div>
                  <div className="rounded-xl border border-brand-border bg-white p-3.5 text-xs">
                    <p className="font-bold text-brand-dark">Examinations</p>
                    <p className="mt-1 text-brand-muted">
                      {studentExams.length} exam(s) •{' '}
                      {studentExams.filter((ex) => ex.passed).length} passed
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'certificates' && (
            <div className="space-y-4">
              {studentCertificates.length === 0 ? (
                <div className="rounded-xl border border-dashed border-brand-border p-6 text-center">
                  <Award className="mx-auto h-8 w-8 text-brand-muted" />
                  <p className="mt-2 text-sm font-bold text-brand-dark">
                    No certificate issued yet
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">
                    Certificates become eligible once the student completes their course and
                    passes the final exam. You can verify payments and issue PDFs in the
                    registry.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Link
                      to="/admin/certificates"
                      onClick={onClose}
                      className="rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover"
                    >
                      Open Certificate Registry
                    </Link>
                    <Link
                      to="/admin/payment-verification"
                      onClick={onClose}
                      className="rounded-xl border border-brand-border px-4 py-2 text-xs font-bold text-brand-dark hover:border-brand-primary"
                    >
                      Payment Verification
                    </Link>
                  </div>
                </div>
              ) : (
                studentCertificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border bg-white p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-brand-dark">{cert.course_name}</p>
                      <p className="text-xs text-brand-muted">
                        ID: {cert.certificate_number} • Payment:{' '}
                        <span className="capitalize">{cert.payment_status}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`${(import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1')}/certificates/${cert.id}/download/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-brand-border px-3 py-1.5 text-xs font-semibold text-brand-primary hover:border-brand-primary"
                      >
                        PDF
                      </a>
                      <button
                        type="button"
                        disabled={notifyingCert}
                        onClick={() => void handleNotifyCertificate(cert.course_name)}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Notify Student
                      </button>
                      <Link
                        to="/admin/payment-verification"
                        onClick={onClose}
                        className="rounded-lg border border-brand-border px-3 py-1.5 text-xs font-semibold text-brand-dark hover:border-brand-primary"
                      >
                        Verify / Issue
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'assignments' && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateAssignment}
                className="space-y-3 rounded-xl border border-brand-border bg-brand-light/40 p-4"
              >
                <p className="text-xs font-bold text-brand-dark">
                  Create &amp; Publish Assignment for Student&apos;s Course
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Assignment Title
                    </label>
                    <input
                      required
                      value={asgTitle}
                      onChange={(e) => setAsgTitle(e.target.value)}
                      placeholder="e.g., Week 1 Setup & Fundamentals Lab"
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">Course</label>
                    <select
                      value={asgCourseId}
                      onChange={(e) => setAsgCourseId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Topic / Module
                    </label>
                    <input
                      value={asgTopic}
                      onChange={(e) => setAsgTopic(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Difficulty
                    </label>
                    <select
                      value={asgDifficulty}
                      onChange={(e) => setAsgDifficulty(e.target.value as CourseLevel)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Duration (mins)
                    </label>
                    <input
                      type="number"
                      min={5}
                      value={asgDuration}
                      onChange={(e) => setAsgDuration(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Total Marks
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={asgMarks}
                      onChange={(e) => setAsgMarks(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Deadline (optional)
                    </label>
                    <input
                      type="datetime-local"
                      value={asgDeadline}
                      onChange={(e) => setAsgDeadline(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-brand-muted">
                      Instructions
                    </label>
                    <textarea
                      rows={3}
                      value={asgInstructions}
                      onChange={(e) => setAsgInstructions(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to="/admin/ai-generator"
                      onClick={onClose}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-primary/30 bg-brand-tint/60 px-3 py-1.5 text-[11px] font-bold text-brand-primary hover:bg-brand-tint"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Generate with AI
                    </Link>
                    <Link
                      to="/admin/question-bank"
                      onClick={onClose}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-white px-3 py-1.5 text-[11px] font-bold text-brand-dark hover:border-brand-primary"
                    >
                      Attach Questions
                    </Link>
                  </div>
                  <button
                    type="submit"
                    disabled={creatingAsg}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {creatingAsg ? 'Creating...' : 'Create & Assign'}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  Assigned Course Assignments
                </p>
                {relevantAssignments.length === 0 && localAssignments.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-brand-border p-4 text-center text-xs text-brand-muted">
                    No assignments linked yet. Create one above to include it in the student&apos;s
                    onboarding pack.
                  </p>
                ) : (
                  [
                    ...localAssignments.map((a) => ({
                      id: a.id,
                      title: a.title,
                      meta: `${a.duration} mins • ${a.total_marks} marks • Just added`,
                    })),
                    ...relevantAssignments.map((a) => ({
                      id: a.id,
                      title: a.title,
                      meta: `${a.duration_minutes} mins • ${a.total_marks} marks • ${a.difficulty}`,
                    })),
                  ].map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-brand-border bg-white p-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-brand-dark">{item.title}</p>
                        <p className="text-xs text-brand-muted">{item.meta}</p>
                      </div>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                        Published
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'send' && (
            <form onSubmit={handleSendPack} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-brand-dark">
                    Course Curriculum Template
                  </label>
                  <select
                    value={packCourseId}
                    onChange={(e) => setPackCourseId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="">General Onboarding (No Specific Course)</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.level} • {c.duration})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-dark">
                    Start Date / Class Schedule (optional)
                  </label>
                  <input
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="e.g., Mon & Wed, 6:00 PM WAT"
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-dark">
                    Meeting / Resource Link (optional)
                  </label>
                  <input
                    value={meetingLink}
                    onChange={(e) => setMeetingLink(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-brand-dark">
                    Extra Instructor / Onboarding Notes (optional)
                  </label>
                  <input
                    value={extraNotes}
                    onChange={(e) => setExtraNotes(e.target.value)}
                    placeholder="e.g., Install VS Code & Python before your first session"
                    className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-brand-dark">Subject</label>
                <input
                  required
                  value={sendSubject}
                  onChange={(e) => setSendSubject(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-brand-dark">
                  Full Onboarding Message (Curriculum + Assignments + Details)
                </label>
                <textarea
                  required
                  rows={10}
                  value={sendMessage}
                  onChange={(e) => setSendMessage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-border px-3 py-2 font-mono text-xs leading-relaxed"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-brand-dark">
                <input
                  type="checkbox"
                  checked={sendAlsoEmail}
                  onChange={(e) => setSendAlsoEmail(e.target.checked)}
                  className="h-4 w-4 rounded border-brand-border text-brand-primary"
                />
                Also email this full pack to {student.email}
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingPack}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white hover:bg-brand-primaryHover disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendingPack ? 'Sending...' : 'Send Onboarding Pack'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
