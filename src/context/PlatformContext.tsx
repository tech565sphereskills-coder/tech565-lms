import React, { createContext, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  AssessmentQuestion,
  Assignment,
  CertificatePaymentStatus,
  CertificateRecord,
  Course,
  CourseModule,
  Enrollment,
  FinalExam,
  MessageItem,
  NotificationItem,
  StudentSubmissionRecord,
  User,
} from '@/types';
import { COURSES } from '@/data/courses';
import {
  INITIAL_ASSIGNMENTS,
  INITIAL_CERTIFICATES,
  INITIAL_ENROLLMENTS,
  INITIAL_EXAMS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SUBMISSIONS,
  MOCK_INSTRUCTORS_DIRECTORY,
  MOCK_STUDENTS_DIRECTORY,
} from '@/data/lmsData';
import { tokenStorage, USE_MOCK_API } from '@/services/api';
import {
  adminCourseService,
  adminUserService,
  assessmentService,
  certificateService,
  courseService,
  enrollmentService,
  messagingService,
  notificationService,
  paymentService,
  siteSettingsService,
  submissionService,
} from '@/services/endpoints';
import { useAuth } from './AuthContext';

export interface CmsSettings {
  organizationName: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  leadProfile: string;
  contactEmail: string;
  contactPhone: string;
}

export interface TuitionReceiptRecord {
  courseId: string;
  courseTitle: string;
  filename: string;
  uploadedAt: string;
  status: CertificatePaymentStatus;
}

export interface UserPreferences {
  emailAlerts: boolean;
  autosave: boolean;
}

const PLATFORM_STORAGE_KEY = 'tech565_platform_state_v1';

interface PersistedPlatformState {
  courses: Course[];
  students: User[];
  instructors: User[];
  enrollments: Enrollment[];
  assignments: Assignment[];
  exams: FinalExam[];
  certificates: CertificateRecord[];
  notifications: NotificationItem[];
  messages: MessageItem[];
  customModules: CourseModule[];
  customQuestions: Array<AssessmentQuestion & { course: string }>;
  cmsSettings: CmsSettings;
  userPreferences: UserPreferences;
  tuitionReceipts: Record<string, TuitionReceiptRecord>;
  assignmentAnswers: Record<string, Record<string, string>>;
}

function loadSavedState(): Partial<PersistedPlatformState> {
  if (!USE_MOCK_API) return {};
  try {
    const raw = localStorage.getItem(PLATFORM_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedPlatformState>) : {};
  } catch {
    return {};
  }
}

interface PlatformContextValue {
  courses: Course[];
  students: User[];
  instructors: User[];
  enrollments: Enrollment[];
  assignments: Assignment[];
  exams: FinalExam[];
  certificates: CertificateRecord[];
  notifications: NotificationItem[];
  messages: MessageItem[];
  submissions: StudentSubmissionRecord[];
  customModules: CourseModule[];
  customQuestions: Array<AssessmentQuestion & { course: string }>;
  cmsSettings: CmsSettings;
  userPreferences: UserPreferences;
  tuitionReceipts: Record<string, TuitionReceiptRecord>;
  isHydrating: boolean;
  syncError: string | null;
  enrollInCourse: (courseId: string, level?: Course['level']) => void;
  toggleLessonComplete: (courseId: string, lessonId: string) => void;
  submitAssignment: (
    assignmentId: string,
    score: number,
    answers: Record<string, string>
  ) => void;
  submitFinalExam: (examId: string, score: number) => void;
  uploadPaymentReceipt: (certificateId: string, filename: string, file?: File) => void;
  uploadCourseTuitionReceipt: (
    courseId: string,
    filename: string,
    courseTitle?: string,
    file?: File
  ) => void;
  adminUpdatePaymentStatus: (
    certificateId: string,
    status: CertificatePaymentStatus
  ) => void;
  adminUpdateTuitionStatus: (
    courseId: string,
    status: CertificatePaymentStatus
  ) => void;
  resetDemoData: () => void;
  resendCertificateEmail: (certificateId: string) => void;
  gradeSubmission: (
    submissionId: string,
    score: number,
    feedback: string
  ) => void;
  addGeneratedAssignment: (assignment: Assignment) => void;
  toggleAssignmentRetry: (assignmentId: string) => void;
  addExam: (exam: FinalExam) => void;
  toggleExamAvailability: (examId: string) => void;
  addCustomModule: (mod: CourseModule) => void;
  addQuestionToBank: (q: AssessmentQuestion & { course: string }) => void;
  updateCmsSettings: (next: Partial<CmsSettings>) => void;
  updateUserPreferences: (next: Partial<UserPreferences>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  markMessageRead: (id: string) => void;
  sendMessageReply: (messageId: string, replyText: string, senderName: string) => void;
  composeMessage: (
    recipient: string,
    subject: string,
    body: string,
    senderName: string,
    senderRole: string
  ) => void;
  addCourse: (course: Course) => void;
  updateCourse: (course: Course) => void;
  addDirectoryUser: (user: User) => void;
  provisionUserAccount: (payload: {
    first_name: string;
    last_name: string;
    email: string;
    phone_number?: string;
    role: 'student' | 'instructor' | 'admin';
    password?: string;
  }) => Promise<User>;
  toggleDirectoryUserStatus: (id: string, role: 'student' | 'instructor') => void;
  removeDirectoryUser: (id: string, role: 'student' | 'instructor') => Promise<void>;
  refreshDirectory: () => Promise<void>;
  assignmentAnswers: Record<string, Record<string, string>>;
}

const PlatformContext = createContext<PlatformContextValue | undefined>(undefined);

const DEFAULT_CMS: CmsSettings = {
  organizationName: 'TECH565 SPHERE SKILLS',
  heroTitle: 'Unlock Your Potential.',
  heroHighlight: 'Build Your Future in Technology.',
  heroSubtitle:
    "Learn in-demand technology skills, develop real-world projects and gain the confidence to succeed in today's digital world.",
  leadProfile: 'Oludare Micheal — Full-Stack Developer • 15 Years Experience',
  contactEmail: 'tech565sphereskills@gmail.com',
  contactPhone: '+2349143483411',
};

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, isAuthenticated } = useAuth();
  const saved = loadSavedState();
  const [courses, setCourses] = useState<Course[]>(saved.courses ?? COURSES);
  const [students, setStudents] = useState<User[]>(
    USE_MOCK_API ? saved.students ?? MOCK_STUDENTS_DIRECTORY : []
  );
  const [instructors, setInstructors] = useState<User[]>(
    USE_MOCK_API ? saved.instructors ?? MOCK_INSTRUCTORS_DIRECTORY : []
  );
  const [enrollments, setEnrollments] = useState<Enrollment[]>(
    USE_MOCK_API ? saved.enrollments ?? INITIAL_ENROLLMENTS : []
  );
  const [assignments, setAssignments] = useState<Assignment[]>(
    USE_MOCK_API ? saved.assignments ?? INITIAL_ASSIGNMENTS : []
  );
  const [exams, setExams] = useState<FinalExam[]>(
    USE_MOCK_API ? saved.exams ?? INITIAL_EXAMS : []
  );
  const [certificates, setCertificates] = useState<CertificateRecord[]>(
    USE_MOCK_API ? saved.certificates ?? INITIAL_CERTIFICATES : []
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    USE_MOCK_API ? saved.notifications ?? INITIAL_NOTIFICATIONS : []
  );
  const [messages, setMessages] = useState<MessageItem[]>(
    USE_MOCK_API ? saved.messages ?? INITIAL_MESSAGES : []
  );
  const [submissions, setSubmissions] = useState<StudentSubmissionRecord[]>(
    USE_MOCK_API ? INITIAL_SUBMISSIONS : []
  );
  const [customModules, setCustomModules] = useState<CourseModule[]>(
    USE_MOCK_API ? saved.customModules ?? [] : []
  );
  const [customQuestions, setCustomQuestions] = useState<
    Array<AssessmentQuestion & { course: string }>
  >(USE_MOCK_API ? saved.customQuestions ?? [] : []);
  const [cmsSettings, setCmsSettings] = useState<CmsSettings>(
    saved.cmsSettings ?? DEFAULT_CMS
  );
  const [userPreferences, setUserPreferences] = useState<UserPreferences>(
    saved.userPreferences ?? { emailAlerts: true, autosave: true }
  );
  const [tuitionReceipts, setTuitionReceipts] = useState<
    Record<string, TuitionReceiptRecord>
  >(USE_MOCK_API ? saved.tuitionReceipts ?? {} : {});
  const [isHydrating, setIsHydrating] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [assignmentAnswers, setAssignmentAnswers] = useState<
    Record<string, Record<string, string>>
  >(
    USE_MOCK_API
      ? saved.assignmentAnswers ?? {
          'asg-2': {
            'rq-1': 'At the top level of a React function component or custom hook',
            'rq-2':
              'Keep state local to one component when isolated, lift it up to a shared parent for sibling sync, and use Context for cross-cutting concerns.',
            'rq-3': `import { useState, useCallback } from 'react';\n\nexport function useToggle(initial = false) {\n  const [value, setValue] = useState(initial);\n  const toggle = useCallback(() => setValue((v) => !v), []);\n  return [value, toggle] as const;\n}`,
          },
        }
      : {}
  );

  // Persist mock platform state across browser refreshes
  useEffect(() => {
    if (!USE_MOCK_API) return;
    try {
      const payload: PersistedPlatformState = {
        courses,
        students,
        instructors,
        enrollments,
        assignments,
        exams,
        certificates,
        notifications,
        messages,
        customModules,
        customQuestions,
        cmsSettings,
        userPreferences,
        tuitionReceipts,
        assignmentAnswers,
      };
      localStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    courses,
    students,
    instructors,
    enrollments,
    assignments,
    exams,
    certificates,
    notifications,
    messages,
    customModules,
    customQuestions,
    cmsSettings,
    userPreferences,
    tuitionReceipts,
    assignmentAnswers,
  ]);

  // Automatically hydrate from Django REST Framework when VITE_USE_MOCK_API=false
  useEffect(() => {
    if (USE_MOCK_API) return;
    let active = true;
    const hydrate = async () => {
      setIsHydrating(true);
      setSyncError(null);
      try {
        const [apiCourses, apiCustomModules, apiSiteSettings] = await Promise.all([
          courseService.listCourses().catch(() => []),
          courseService.listCustomModules().catch(() => []),
          siteSettingsService.getPublicSettings().catch(() => null),
        ]);
        if (!active) return;
        if (apiCourses.length) setCourses(apiCourses);
        if (apiCustomModules.length) setCustomModules(apiCustomModules);
        if (apiSiteSettings) {
          setCmsSettings((prev) => ({
            ...prev,
            organizationName: String(apiSiteSettings.organization_name ?? prev.organizationName),
            heroTitle: String(apiSiteSettings.hero_title ?? prev.heroTitle),
            heroHighlight: String(apiSiteSettings.hero_highlight ?? prev.heroHighlight),
            heroSubtitle: String(apiSiteSettings.hero_subtitle ?? prev.heroSubtitle),
            leadProfile: String(apiSiteSettings.lead_profile ?? prev.leadProfile),
            contactEmail: String(apiSiteSettings.contact_email ?? prev.contactEmail),
            contactPhone: String(apiSiteSettings.contact_phone ?? prev.contactPhone),
          }));
        }

        if (isAuthenticated && tokenStorage.getAccess()) {
          const isStaff = user?.role === 'admin' || user?.role === 'instructor';
          let directoryError: string | null = null;
          const [
            apiEnrollments,
            apiAssignments,
            apiExams,
            apiSubs,
            apiQBank,
            apiCerts,
            apiNotifs,
            apiMsgs,
            apiUsers,
          ] = await Promise.all([
            enrollmentService.listEnrollments().catch(() => []),
            assessmentService.listAssignments().catch(() => []),
            assessmentService.listFinalExams().catch(() => []),
            submissionService.listSubmissions().catch(() => []),
            isStaff ? assessmentService.listQuestionBank().catch(() => []) : Promise.resolve([]),
            certificateService.listCertificates().catch(() => []),
            notificationService.listNotifications().catch(() => []),
            messagingService.listMessages().catch(() => []),
            isStaff
              ? adminUserService.listUsers().catch((err: unknown) => {
                  directoryError =
                    err instanceof Error
                      ? err.message
                      : 'Could not load registered users from the server.';
                  return null;
                })
              : Promise.resolve(null),
          ]);
          if (!active) return;
          setEnrollments(apiEnrollments);
          setAssignments(apiAssignments);
          setExams(apiExams);
          setSubmissions(apiSubs);
          setCustomQuestions(apiQBank);
          setCertificates(apiCerts);
          setNotifications(apiNotifs);
          setMessages(apiMsgs);

          if (isStaff) {
            if (apiUsers) {
              setStudents(apiUsers.filter((u) => u.role === 'student'));
              setInstructors(apiUsers.filter((u) => u.role === 'instructor'));
            } else if (directoryError) {
              setSyncError(directoryError);
            }
          } else if (user?.role === 'student') {
            const myPayments = await paymentService.listMyPayments().catch(() => []);
            if (!active) return;
            const nextTuition: Record<string, TuitionReceiptRecord> = {};
            myPayments
              .filter((p) => String(p.purpose) === 'course' && p.course)
              .forEach((p) => {
                const cId = String(p.course);
                const recs = Array.isArray(p.receipts)
                  ? (p.receipts as Array<Record<string, unknown>>)
                  : [];
                const statusRaw = String(p.status ?? 'under_review');
                const mappedStatus: CertificatePaymentStatus =
                  statusRaw === 'approved'
                    ? 'approved'
                    : statusRaw === 'rejected'
                    ? 'rejected'
                    : 'pending_verification';
                nextTuition[cId] = {
                  courseId: cId,
                  courseTitle: String(p.course_title ?? cId),
                  filename: String(recs[0]?.original_filename ?? 'Receipt uploaded'),
                  uploadedAt: String(p.updated_at ?? p.created_at ?? ''),
                  status: mappedStatus,
                };
              });
            setTuitionReceipts(nextTuition);
          }
        } else {
          setEnrollments([]);
          setAssignments([]);
          setExams([]);
          setSubmissions([]);
          setCustomQuestions([]);
          setCertificates([]);
          setNotifications([]);
          setMessages([]);
          setStudents([]);
          setInstructors([]);
        }
      } catch (err) {
        if (active) {
          setSyncError(
            err instanceof Error
              ? err.message
              : 'Unable to sync with backend API.'
          );
        }
      } finally {
        if (active) setIsHydrating(false);
      }
    };
    hydrate();
    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.id, user?.role]);

  const enrollInCourse = (courseId: string, level?: Course['level']) => {
    void enrollmentService.enroll(courseId, level).catch(() => {
      toast.error('Could not save course enrollment to the server.');
    });
    setEnrollments((prev) => {
      if (prev.some((e) => e.course_id === courseId)) {
        return level
          ? prev.map((e) =>
              e.course_id === courseId ? { ...e, selected_level: level } : e
            )
          : prev;
      }
      return [
        ...prev,
        {
          id: `enr-${Date.now()}`,
          student_id: user?.id ?? '',
          course_id: courseId,
          selected_level: level || 'Beginner',
          progress_percentage: 0,
          completed_topics: 0,
          total_topics: 4,
          completed_lesson_ids: [],
          status: 'in_progress',
          last_accessed: 'Just started',
        },
      ];
    });
  };

  const toggleLessonComplete = (courseId: string, lessonId: string) => {
    void enrollmentService.toggleLesson(courseId, lessonId).catch(() => undefined);
    setEnrollments((prev) =>
      prev.map((enr) => {
        if (enr.course_id !== courseId) return enr;
        const exists = enr.completed_lesson_ids.includes(lessonId);
        const nextIds = exists
          ? enr.completed_lesson_ids.filter((id) => id !== lessonId)
          : [...enr.completed_lesson_ids, lessonId];
        const denom = Math.max(1, enr.total_topics || 4);
        const nextPct =
          nextIds.length === 0
            ? 0
            : Math.min(100, Math.round((nextIds.length / denom) * 100));
        return {
          ...enr,
          completed_lesson_ids: nextIds,
          completed_topics: Math.min(enr.total_topics, nextIds.length),
          progress_percentage: nextPct,
          status: nextPct === 100 ? 'completed' : 'in_progress',
          last_accessed: 'Just now',
        };
      })
    );
  };

  const submitAssignment = (
    assignmentId: string,
    score: number,
    answers: Record<string, string>
  ) => {
    void assessmentService
      .submitAssignment(assignmentId, answers, score)
      .catch(() => undefined);
    setAssignmentAnswers((prev) => ({ ...prev, [assignmentId]: answers }));
    setAssignments((prev) =>
      prev.map((asg) =>
        asg.id === assignmentId
          ? {
              ...asg,
              status: 'graded',
              score,
              instructor_feedback:
                score >= asg.total_marks * 0.6
                  ? 'Strong practical and conceptual performance. Proceed to the next module.'
                  : 'Good attempt. Please review the highlighted explanations and retry when ready.',
              recommended_revision_topics:
                score >= asg.total_marks * 0.6
                  ? ['Clean Code Refactoring']
                  : [asg.topic, 'Debugging Edge Cases'],
            }
          : asg
      )
    );
  };

  const submitFinalExam = (examId: string, score: number) => {
    void assessmentService.submitFinalExam(examId, score).catch(() => undefined);
    let targetCourseId = '';
    let passedFlag = false;
    setExams((prev) =>
      prev.map((ex) => {
        if (ex.id !== examId) return ex;
        targetCourseId = ex.course_id;
        passedFlag = score >= ex.pass_mark;
        return {
          ...ex,
          status: 'completed',
          score,
          passed: passedFlag,
          completed_at: new Date().toISOString().split('T')[0],
        };
      })
    );
    if (targetCourseId && passedFlag) {
      setCertificates((prev) =>
        prev.map((cert) =>
          cert.course_id === targetCourseId
            ? {
                ...cert,
                eligible: true,
                course_completed: true,
                exam_passed: true,
                completion_date: new Date().toLocaleDateString('en-US', {
                  month: 'long',
                  day: '2-digit',
                  year: 'numeric',
                }),
              }
            : cert
        )
      );
    }
  };

  const uploadPaymentReceipt = (
    certificateId: string,
    filename: string,
    file?: File
  ) => {
    const targetCert = certificates.find((c) => c.id === certificateId);
    if (!USE_MOCK_API && file && targetCert) {
      void paymentService
        .createAndUploadReceipt(targetCert.course_id, file)
        .catch(() => undefined);
    }
    // Never auto-approve on frontend; transitions strictly to pending_verification
    setCertificates((prev) =>
      prev.map((cert) =>
        cert.id === certificateId
          ? {
              ...cert,
              payment_status: 'pending_verification',
              receipt_filename: filename,
              receipt_uploaded_at: new Date().toLocaleString(),
            }
          : cert
      )
    );
  };

  const uploadCourseTuitionReceipt = (
    courseId: string,
    filename: string,
    courseTitle?: string,
    file?: File
  ) => {
    if (!USE_MOCK_API && file) {
      void paymentService
        .createAndUploadCourseTuitionReceipt(courseId, file)
        .catch(() => {
          toast.error('Could not upload tuition receipt to server.');
        });
    }
    // Strictly pending_verification until admin verifies Moniepoint receipt
    const resolvedTitle =
      courseTitle ||
      courses.find((c) => c.id === courseId)?.title ||
      courseId;
    setTuitionReceipts((prev) => ({
      ...prev,
      [courseId]: {
        courseId,
        courseTitle: resolvedTitle,
        filename,
        uploadedAt: new Date().toLocaleString(),
        status: 'pending_verification',
      },
    }));
  };

  const adminUpdateTuitionStatus = (
    courseId: string,
    status: CertificatePaymentStatus
  ) => {
    setTuitionReceipts((prev) => {
      const existing = prev[courseId];
      if (!existing) return prev;
      return {
        ...prev,
        [courseId]: { ...existing, status },
      };
    });
  };

  const resetDemoData = () => {
    localStorage.removeItem(PLATFORM_STORAGE_KEY);
    setCourses(COURSES);
    setStudents(MOCK_STUDENTS_DIRECTORY);
    setInstructors(MOCK_INSTRUCTORS_DIRECTORY);
    setEnrollments(INITIAL_ENROLLMENTS);
    setAssignments(INITIAL_ASSIGNMENTS);
    setExams(INITIAL_EXAMS);
    setCertificates(INITIAL_CERTIFICATES);
    setNotifications(INITIAL_NOTIFICATIONS);
    setMessages(INITIAL_MESSAGES);
    setCustomModules([]);
    setCustomQuestions([]);
    setCmsSettings(DEFAULT_CMS);
    setUserPreferences({ emailAlerts: true, autosave: true });
    setTuitionReceipts({});
  };

  const adminUpdatePaymentStatus = (
    certificateId: string,
    status: CertificatePaymentStatus
  ) => {
    void certificateService
      .updatePaymentStatus(certificateId, status)
      .catch(() => undefined);
    setCertificates((prev) =>
      prev.map((cert) =>
        cert.id === certificateId
          ? {
              ...cert,
              payment_status: status,
              email_sent_status:
                status === 'approved' ? 'sent' : cert.email_sent_status,
            }
          : cert
      )
    );
  };

  const resendCertificateEmail = (certificateId: string) => {
    setCertificates((prev) =>
      prev.map((cert) =>
        cert.id === certificateId
          ? { ...cert, email_sent_status: 'sent' }
          : cert
      )
    );
  };

  const gradeSubmission = (
    submissionId: string,
    score: number,
    feedback: string
  ) => {
    void submissionService
      .gradeSubmission(submissionId, score, feedback)
      .catch(() => undefined);
    setSubmissions((prev) =>
      prev.map((sub) =>
        sub.id === submissionId
          ? { ...sub, score, status: 'graded', ai_feedback: feedback }
          : sub
      )
    );
  };

  const addGeneratedAssignment = (assignment: Assignment) => {
    void assessmentService.createAssignment(assignment).catch(() => undefined);
    setAssignments((prev) => [assignment, ...prev]);
  };

  const toggleAssignmentRetry = (assignmentId: string) => {
    const current = assignments.find((a) => a.id === assignmentId);
    if (current) {
      void assessmentService
        .toggleAssignmentRetry(assignmentId, !current.allow_retry)
        .catch(() => undefined);
    }
    setAssignments((prev) =>
      prev.map((a) =>
        a.id === assignmentId ? { ...a, allow_retry: !a.allow_retry } : a
      )
    );
  };

  const addExam = (exam: FinalExam) => {
    void assessmentService.createFinalExam(exam).catch(() => undefined);
    setExams((prev) => [exam, ...prev]);
  };

  const toggleExamAvailability = (examId: string) => {
    const current = exams.find((e) => e.id === examId);
    if (current) {
      void assessmentService
        .toggleExamAvailability(examId, !current.available)
        .catch(() => undefined);
    }
    setExams((prev) =>
      prev.map((ex) => {
        if (ex.id !== examId) return ex;
        const nextAvail = !ex.available;
        return {
          ...ex,
          available: nextAvail,
          eligible: nextAvail,
          status:
            ex.status === 'completed'
              ? 'completed'
              : nextAvail
              ? 'available'
              : 'locked',
        };
      })
    );
  };

  const addCustomModule = (mod: CourseModule) => {
    void courseService.publishModule(mod.course_id, mod).catch(() => undefined);
    setCustomModules((prev) => [...prev, mod]);
    const targetCourse = courses.find((c) => c.id === mod.course_id)?.title;
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `New Module Published${targetCourse ? `: ${targetCourse}` : ''}`,
        message: `${mod.title} is now available inside your course curriculum and lesson reader.`,
        time: 'Just now',
        read: false,
        category: 'course',
      },
      ...prev,
    ]);
  };

  const addQuestionToBank = (q: AssessmentQuestion & { course: string }) => {
    void assessmentService.createQuestionBankItem(q).catch(() => undefined);
    setCustomQuestions((prev) => [q, ...prev]);
  };

  const updateCmsSettings = (next: Partial<CmsSettings>) => {
    if (!USE_MOCK_API) {
      void siteSettingsService
        .updateAdminSettings({
          ...(next.organizationName !== undefined ? { organization_name: next.organizationName } : {}),
          ...(next.heroTitle !== undefined ? { hero_title: next.heroTitle } : {}),
          ...(next.heroHighlight !== undefined ? { hero_highlight: next.heroHighlight } : {}),
          ...(next.heroSubtitle !== undefined ? { hero_subtitle: next.heroSubtitle } : {}),
          ...(next.leadProfile !== undefined ? { lead_profile: next.leadProfile } : {}),
          ...(next.contactEmail !== undefined ? { contact_email: next.contactEmail } : {}),
          ...(next.contactPhone !== undefined ? { contact_phone: next.contactPhone } : {}),
        })
        .catch(() => undefined);
    }
    setCmsSettings((prev) => ({ ...prev, ...next }));
  };

  const updateUserPreferences = (next: Partial<UserPreferences>) => {
    setUserPreferences((prev) => ({ ...prev, ...next }));
  };

  const markNotificationRead = (id: string) => {
    void notificationService.markRead(id).catch(() => undefined);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    void notificationService.markAllRead().catch(() => undefined);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markMessageRead = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
    );
  };

  const sendMessageReply = (
    messageId: string,
    replyText: string,
    senderName: string
  ) => {
    const clean = replyText.trim();
    if (!clean) return;
    if (!USE_MOCK_API) {
      void messagingService
        .sendMessage({ conversation_id: messageId, body: clean })
        .catch(() => undefined);
    }
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              unread: false,
              preview: `You: ${clean.slice(0, 72)}`,
              timestamp: 'Just now',
              body: `${m.body}\n\n---\n${senderName} (Just now):\n${clean}`,
            }
          : m
      )
    );
  };

  const composeMessage = (
    recipient: string,
    subject: string,
    body: string,
    senderName: string,
    senderRole: string
  ) => {
    const cleanSubject = subject.trim();
    const cleanBody = body.trim();
    if (!cleanSubject || !cleanBody) return;
    setMessages((prev) => [
      {
        id: `msg-${Date.now()}`,
        sender_name: `${senderName} → ${recipient}`,
        sender_role: senderRole,
        subject: cleanSubject,
        preview: cleanBody.slice(0, 80),
        body: cleanBody,
        timestamp: 'Just now',
        unread: false,
      },
      ...prev,
    ]);
  };

  const addCourse = (course: Course) => {
    void adminCourseService.createCourse(course).catch(() => {
      toast.error(`Could not save "${course.title}" to the server.`);
    });
    setCourses((prev) => [course, ...prev]);
  };

  const updateCourse = (updated: Course) => {
    void adminCourseService.updateCourse(updated).catch(() => {
      toast.error(`Could not update "${updated.title}" on the server.`);
    });
    setCourses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const addDirectoryUser = (u: User) => {
    if (u.role === 'instructor') {
      setInstructors((prev) => [u, ...prev]);
    } else if (u.role === 'student') {
      setStudents((prev) => [u, ...prev]);
    }
  };

  const provisionUserAccount: PlatformContextValue['provisionUserAccount'] = async (
    payload
  ) => {
    const created = await adminUserService.createUser(payload);
    addDirectoryUser(created);
    return created;
  };

  const toggleDirectoryUserStatus = (
    id: string,
    role: 'student' | 'instructor'
  ) => {
    const targetList = role === 'instructor' ? instructors : students;
    const current = targetList.find((u) => u.id === id);
    const prevStatus: User['status'] = current?.status ?? 'pending';
    const nextStatus: User['status'] =
      current?.status === 'active' ? 'inactive' : 'active';

    const setStatus = (statusVal: User['status']) => {
      const flip = (list: User[]) =>
        list.map((u) => (u.id === id ? { ...u, status: statusVal } : u));
      if (role === 'instructor') setInstructors(flip);
      else setStudents(flip);
    };

    setStatus(nextStatus);
    void adminUserService.updateUserStatus(id, nextStatus).catch(() => {
      setStatus(prevStatus);
      toast.error('Could not update account status on the server.');
    });
  };

  const removeDirectoryUser = async (
    id: string,
    role: 'student' | 'instructor'
  ) => {
    await adminUserService.deleteUser(id);
    if (role === 'instructor') {
      setInstructors((prev) => prev.filter((u) => u.id !== id));
    } else {
      setStudents((prev) => prev.filter((u) => u.id !== id));
      setEnrollments((prev) => prev.filter((e) => e.student_id !== id));
    }
  };

  const refreshDirectory = async () => {
    if (USE_MOCK_API || !isAuthenticated || !tokenStorage.getAccess()) return;
    if (user?.role !== 'admin' && user?.role !== 'instructor') return;
    const [apiUsers, apiEnrollments] = await Promise.all([
      adminUserService.listUsers(),
      enrollmentService.listEnrollments(),
    ]);
    setStudents(apiUsers.filter((u) => u.role === 'student'));
    setInstructors(apiUsers.filter((u) => u.role === 'instructor'));
    setEnrollments(apiEnrollments);
  };

  return (
    <PlatformContext.Provider
      value={{
        courses,
        students,
        instructors,
        enrollments,
        assignments,
        exams,
        certificates,
        notifications,
        messages,
        submissions,
        customModules,
        customQuestions,
        cmsSettings,
        userPreferences,
        tuitionReceipts,
        isHydrating,
        syncError,
        enrollInCourse,
        toggleLessonComplete,
        submitAssignment,
        submitFinalExam,
        uploadPaymentReceipt,
        uploadCourseTuitionReceipt,
        adminUpdatePaymentStatus,
        adminUpdateTuitionStatus,
        resetDemoData,
        resendCertificateEmail,
        gradeSubmission,
        addGeneratedAssignment,
        toggleAssignmentRetry,
        addExam,
        toggleExamAvailability,
        addCustomModule,
        addQuestionToBank,
        updateCmsSettings,
        updateUserPreferences,
        markNotificationRead,
        markAllNotificationsRead,
        markMessageRead,
        sendMessageReply,
        composeMessage,
        addCourse,
        updateCourse,
        addDirectoryUser,
        provisionUserAccount,
        toggleDirectoryUserStatus,
        removeDirectoryUser,
        refreshDirectory,
        assignmentAnswers,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used inside PlatformProvider');
  return ctx;
}
