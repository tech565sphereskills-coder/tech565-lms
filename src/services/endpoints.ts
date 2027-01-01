/**
 * Centralized DRF API endpoints map & typed service adapters.
 * Every service defaults to local mock state while USE_MOCK_API is true,
 * and seamlessly switches to live Django REST Framework endpoints once connected.
 */
import {
  apiClient,
  tokenStorage,
  unwrapApiData,
  unwrapPaginated,
  USE_MOCK_API,
} from './api';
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
  DEMO_USERS,
  INITIAL_ASSIGNMENTS,
  INITIAL_CERTIFICATES,
  INITIAL_ENROLLMENTS,
  INITIAL_EXAMS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SUBMISSIONS,
} from '@/data/lmsData';

export const DRF_ENDPOINTS = {
  auth: {
    login: '/auth/login/',
    token: '/auth/token/',
    register: '/auth/register/',
    logout: '/auth/logout/',
    refresh: '/auth/token/refresh/',
    verifyEmail: '/auth/verify-email/',
    forgotPassword: '/auth/password/reset/',
    resetPasswordConfirm: '/auth/password/reset/confirm/',
    changePassword: '/auth/password/change/',
    me: '/auth/me/',
  },
  students: {
    me: '/students/me/',
    profile: '/students/profile/',
    progress: '/students/progress/',
  },
  instructors: {
    list: '/instructors/',
    me: '/instructors/me/',
    students: '/instructors/students/',
    analytics: '/instructor/analytics/',
  },
  courses: {
    list: '/courses/',
    categories: '/courses/categories/',
    detail: (slug: string) => `/courses/${encodeURIComponent(slug)}/`,
    curriculum: (id: string) => `/courses/${id}/curriculum/`,
    enroll: (id: string) => `/courses/${id}/enroll/`,
  },
  curriculum: {
    modules: '/curriculum/modules/',
    moduleDetail: (id: string) => `/curriculum/modules/${id}/`,
    topics: '/curriculum/topics/',
    topicDetail: (id: string) => `/curriculum/topics/${id}/`,
  },
  lessons: {
    list: '/lessons/',
    detail: (id: string) => `/lessons/${id}/`,
    complete: (id: string) => `/lessons/${id}/complete/`,
    toggle: (id: string) => `/lessons/${id}/toggle/`,
    materials: '/learning-materials/',
  },
  enrollments: {
    list: '/enrollments/',
    detail: (id: string) => `/enrollments/${id}/`,
    progress: (id: string) => `/enrollments/${id}/progress/`,
    timetable: (id: string) => `/enrollments/${id}/timetable/`,
    approve: (id: string) => `/enrollments/${id}/approve/`,
    reject: (id: string) => `/enrollments/${id}/reject/`,
  },
  attendance: {
    list: '/attendance/',
    detail: (id: string) => `/attendance/${id}/`,
    excuse: (id: string) => `/attendance/${id}/excuse/`,
    reviewExcuse: (id: string) => `/attendance/${id}/review-excuse/`,
  },
  assignments: {
    list: '/assignments/',
    detail: (id: string) => `/assignments/${id}/`,
    attachQuestions: (id: string) => `/assignments/${id}/attach-questions/`,
    publish: (id: string) => `/assignments/${id}/publish/`,
    start: (id: string) => `/assignments/${id}/start/`,
    attempts: (id: string) => `/assignments/${id}/attempts/`,
    saveAnswer: (attemptId: string) => `/assignments/attempts/${attemptId}/save-answer/`,
    submitAttempt: (attemptId: string) => `/assignments/attempts/${attemptId}/submit/`,
    result: (attemptId: string) => `/assignments/attempts/${attemptId}/result/`,
    review: (attemptId: string) => `/assignments/attempts/${attemptId}/review/`,
  },
  exams: {
    list: '/examinations/',
    detail: (id: string) => `/examinations/${id}/`,
    start: (id: string) => `/examinations/${id}/start/`,
    saveAnswer: (attemptId: string) => `/examinations/attempts/${attemptId}/save-answer/`,
    submitAttempt: (attemptId: string) => `/examinations/attempts/${attemptId}/submit/`,
    result: (attemptId: string) => `/examinations/attempts/${attemptId}/result/`,
    review: (attemptId: string) => `/examinations/attempts/${attemptId}/review/`,
  },
  questionBank: {
    list: '/questions/',
    detail: (id: string) => `/questions/${id}/`,
    approve: '/questions/approve/',
  },
  ai: {
    generateQuestions: '/ai/generate-questions/',
    jobs: '/ai/generation-jobs/',
    jobDetail: (id: string) => `/ai/generation-jobs/${id}/`,
    regenerateQuestion: (id: string) => `/ai/questions/${id}/regenerate/`,
    gradeTheory: '/ai/grade-theory/',
  },
  submissions: {
    list: '/submissions/',
    grade: (id: string) => `/submissions/${id}/grade/`,
  },
  grading: {
    override: (gradeId: string) => `/grading/grades/${gradeId}/override/`,
    release: (gradeId: string) => `/grading/grades/${gradeId}/release/`,
  },
  certificates: {
    list: '/certificates/',
    eligibility: (courseId: string) =>
      `/certificates/eligibility/?course=${encodeURIComponent(courseId)}`,
    preview: (id: string) => `/certificates/${id}/preview/`,
    download: (id: string) => `/certificates/${id}/download/`,
    verify: (certNumber: string) =>
      `/certificates/verify/${encodeURIComponent(certNumber)}/`,
  },
  payments: {
    list: '/payments/',
    settings: '/payments/settings/',
    createCertificate: '/payments/certificate/',
    createCourse: '/payments/course/',
    checkout: '/payments/checkout/',
    paystackWebhook: '/payments/webhooks/paystack/',
    flutterwaveWebhook: '/payments/webhooks/flutterwave/',
    uploadReceipt: (paymentId: string) => `/payments/${paymentId}/upload-receipt/`,
    status: (paymentId: string) => `/payments/${paymentId}/status/`,
    adminList: '/admin/payments/',
    adminSettings: '/admin/payments/settings/',
    adminApprove: (paymentId: string) => `/admin/payments/${paymentId}/approve/`,
    adminReject: (paymentId: string) => `/admin/payments/${paymentId}/reject/`,
  },
  siteSettings: {
    public: '/site-settings/',
    admin: '/admin/site-settings/',
  },
  notifications: {
    list: '/notifications/',
    markRead: (id: string) => `/notifications/${id}/read/`,
    markAllRead: '/notifications/read-all/',
    broadcast: '/admin/notifications/broadcast/',
  },
  messaging: {
    messages: '/messages/',
    conversations: '/messages/conversations/',
    conversationDetail: (id: string) => `/messages/conversations/${id}/`,
  },
  contact: {
    submit: '/contact/',
    adminList: '/admin/contact/',
    adminDetail: (id: string) => `/admin/contact/${id}/`,
  },
  admin: {
    users: '/admin/users/',
    userDetail: (id: string) => `/admin/users/${id}/`,
    userActivate: (id: string) => `/admin/users/${id}/activate/`,
    userDeactivate: (id: string) => `/admin/users/${id}/deactivate/`,
    students: '/admin/students/',
    instructors: '/admin/instructors/',
    courses: '/admin/courses/',
    analytics: '/admin/analytics/',
    dashboard: '/admin/dashboard/',
    auditLogs: '/audit-logs/',
  },
};

function mapCourseFromApi(raw: Record<string, unknown>): Course {
  return {
    id: String(raw.id ?? ''),
    slug: String(raw.slug ?? ''),
    title: String(raw.title ?? ''),
    category: (raw.category_name ?? raw.category ?? 'Programming Languages') as Course['category'],
    level: (raw.level ?? raw.difficulty_level ?? 'Beginner') as Course['level'],
    duration: String(raw.duration ?? ''),
    price: String(raw.price_display ?? raw.price ?? ''),
    short_description: String(raw.short_description ?? ''),
    overview: String(raw.overview ?? raw.description ?? ''),
    image_url: String(raw.image_url ?? raw.image ?? ''),
    topics: Array.isArray(raw.topics_summary)
      ? (raw.topics_summary as string[])
      : Array.isArray(raw.topics)
      ? (raw.topics as string[])
      : [],
    curriculum: Array.isArray(raw.curriculum)
      ? (raw.curriculum as Course['curriculum'])
      : [],
    instructor_name: String(raw.instructor_name ?? 'Oludare Micheal'),
    instructor_title: String(raw.instructor_title ?? 'TECH565 Lead Instructor'),
    total_lessons: Number(raw.total_lessons ?? 0),
    is_programming: Boolean(raw.is_programming ?? true),
    default_language: String(raw.default_language ?? 'python'),
  };
}

function mapEnrollmentFromApi(raw: Record<string, unknown>): Enrollment {
  const apiStatus = String(raw.status ?? 'active');
  return {
    id: String(raw.id ?? ''),
    student_id: String(raw.student ?? raw.student_id ?? ''),
    course_id: String(raw.course ?? raw.course_id ?? ''),
    selected_level: raw.selected_level as Enrollment['selected_level'],
    progress_percentage: Number(raw.progress_percentage ?? 0),
    completed_topics: Number(raw.completed_lessons_count ?? raw.completed_topics ?? 0),
    total_topics: Number(raw.total_lessons_count ?? raw.total_topics ?? 0),
    completed_lesson_ids: Array.isArray(raw.completed_lesson_ids)
      ? (raw.completed_lesson_ids as string[])
      : [],
    status: apiStatus === 'completed' ? 'completed' : 'in_progress',
    last_accessed: String(raw.updated_at ?? raw.last_accessed ?? 'Recently'),
  };
}

function mapCertificateStatus(apiStatus: string): CertificatePaymentStatus {
  switch (apiStatus) {
    case 'issued':
    case 'approved':
      return 'approved';
    case 'pending_payment_verification':
    case 'under_review':
    case 'pending_verification':
      return 'pending_verification';
    case 'rejected':
    case 'revoked':
      return 'rejected';
    default:
      return 'unpaid';
  }
}

function mapCertificateFromApi(raw: Record<string, unknown>): CertificateRecord {
  const certStatus = String(raw.status ?? 'eligible_unpaid');
  return {
    id: String(raw.id ?? ''),
    certificate_number: String(raw.certificate_id ?? raw.certificate_number ?? ''),
    student_name: String(raw.student_name ?? ''),
    student_email: String(raw.student_email ?? ''),
    course_id: String(raw.course ?? raw.course_id ?? ''),
    course_name: String(raw.course_title ?? raw.course_name ?? ''),
    training_topics: Array.isArray(raw.training_topics)
      ? (raw.training_topics as string[])
      : [],
    completion_date: String(raw.completion_date ?? ''),
    eligible: certStatus !== 'revoked',
    course_completed: true,
    exam_passed: true,
    payment_status: mapCertificateStatus(certStatus),
    email_sent_status: (raw.email_sent_status ?? 'not_sent') as CertificateRecord['email_sent_status'],
    issuer_signatory: String(raw.issuer_signatory ?? 'Oludare Micheal'),
    issuer_role: String(raw.issuer_role ?? 'Director of Engineering, TECH565 SPHERE SKILLS'),
  };
}

export const authService = {
  async login(email: string, password: string): Promise<User> {
    if (USE_MOCK_API) {
      const matched = Object.values(DEMO_USERS).find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
      tokenStorage.setTokens('mock-jwt-access', 'mock-jwt-refresh');
      return matched ?? { ...DEMO_USERS.student, email };
    }
    const { data } = await apiClient.post(DRF_ENDPOINTS.auth.login, {
      email,
      password,
    });
    const inner = unwrapApiData<{ access?: string; refresh?: string; user?: User }>(data);
    if (inner.access) {
      tokenStorage.setTokens(inner.access, inner.refresh);
    }
    return (inner.user ?? inner) as User;
  },
  async register(payload: Record<string, unknown>): Promise<{
    user: User;
    dev_verification_code?: string;
    email_delivery_mode?: string;
  }> {
    if (USE_MOCK_API) {
      return {
        user: {
          ...DEMO_USERS.student,
          id: `stu-${Date.now()}`,
          first_name: String(payload.first_name ?? ''),
          last_name: String(payload.last_name ?? ''),
          email: String(payload.email ?? ''),
        },
        email_delivery_mode: 'mock',
      };
    }
    const { data } = await apiClient.post(DRF_ENDPOINTS.auth.register, payload);
    const inner = unwrapApiData<{
      user?: User;
      access?: string;
      refresh?: string;
      dev_verification_code?: string;
      email_delivery_mode?: string;
    }>(data);
    if (inner.access) {
      tokenStorage.setTokens(inner.access, inner.refresh);
    }
    return {
      user: (inner.user ?? inner) as User,
      dev_verification_code: inner.dev_verification_code,
      email_delivery_mode: inner.email_delivery_mode,
    };
  },
  async logout(refreshOverride?: string, accessOverride?: string): Promise<void> {
    if (USE_MOCK_API) return;
    const refresh = refreshOverride ?? tokenStorage.getRefresh();
    const access = accessOverride ?? tokenStorage.getAccess();
    if (refresh) {
      await apiClient
        .post(
          DRF_ENDPOINTS.auth.logout,
          { refresh },
          access ? { headers: { Authorization: `Bearer ${access}` } } : undefined
        )
        .catch(() => undefined);
    }
  },
  async getMe(): Promise<User | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.auth.me);
    return unwrapApiData<User>(data);
  },
  async updateProfile(updates: Partial<User>): Promise<User | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.patch(DRF_ENDPOINTS.auth.me, updates);
    return unwrapApiData<User>(data);
  },
  async forgotPassword(email: string): Promise<{ sent: boolean }> {
    if (USE_MOCK_API) return { sent: true };
    await apiClient.post(DRF_ENDPOINTS.auth.forgotPassword, { email });
    return { sent: true };
  },
  async resetPasswordConfirm(
    password: string,
    token = 'demo-token'
  ): Promise<{ reset: boolean }> {
    if (USE_MOCK_API) return { reset: true };
    await apiClient.post(DRF_ENDPOINTS.auth.resetPasswordConfirm, {
      new_password: password,
      new_password_confirm: password,
      token,
    });
    return { reset: true };
  },
  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ changed: boolean }> {
    if (USE_MOCK_API) return { changed: true };
    await apiClient.post(DRF_ENDPOINTS.auth.changePassword, {
      current_password: currentPassword,
      new_password: newPassword,
      new_password_confirmation: newPassword,
    });
    return { changed: true };
  },
  async verifyEmail(email: string, code: string): Promise<{ verified: boolean }> {
    if (USE_MOCK_API) return { verified: code.trim().length >= 4 };
    await apiClient.post(DRF_ENDPOINTS.auth.verifyEmail, { email, token: code, code });
    return { verified: true };
  },
  async resendVerificationCode(email: string): Promise<{
    sent: boolean;
    dev_verification_code?: string;
    email_delivery_mode?: string;
  }> {
    if (USE_MOCK_API) return { sent: true, email_delivery_mode: 'mock' };
    const { data } = await apiClient.post(DRF_ENDPOINTS.auth.verifyEmail, { email, resend: true });
    const inner = unwrapApiData<{
      sent?: boolean;
      dev_verification_code?: string;
      email_delivery_mode?: string;
    }>(data);
    return {
      sent: Boolean(inner?.sent ?? true),
      dev_verification_code: inner?.dev_verification_code,
      email_delivery_mode: inner?.email_delivery_mode,
    };
  },
};

export const courseService = {
  async listCourses(): Promise<Course[]> {
    if (USE_MOCK_API) return COURSES;
    const { data } = await apiClient.get(DRF_ENDPOINTS.courses.list);
    return unwrapPaginated<Record<string, unknown>>(data).map(mapCourseFromApi);
  },
  async getCourseBySlug(slug: string): Promise<Course | undefined> {
    if (USE_MOCK_API) return COURSES.find((c) => c.slug === slug);
    const { data } = await apiClient.get(DRF_ENDPOINTS.courses.detail(slug));
    const raw = unwrapApiData<Record<string, unknown>>(data);
    return mapCourseFromApi(raw);
  },
  async listCustomModules(): Promise<CourseModule[]> {
    if (USE_MOCK_API) return [];
    const { data } = await apiClient.get(DRF_ENDPOINTS.curriculum.modules);
    return unwrapPaginated<CourseModule>(data);
  },
  async publishModule(courseId: string, mod: CourseModule): Promise<CourseModule> {
    if (USE_MOCK_API) return mod;
    const { data } = await apiClient.post(DRF_ENDPOINTS.curriculum.modules, {
      ...mod,
      course: courseId,
    });
    return unwrapApiData<CourseModule>(data);
  },
  async listLessonsByCourse(
    courseId: string
  ): Promise<Array<{ id: string; title: string; topic?: string }>> {
    if (USE_MOCK_API) return [];
    const { data } = await apiClient.get(
      `${DRF_ENDPOINTS.lessons.list}?topic__module__course=${encodeURIComponent(courseId)}`
    );
    return unwrapPaginated<Record<string, unknown>>(data).map((raw) => ({
      id: String(raw.id ?? ''),
      title: String(raw.title ?? 'Lesson'),
      topic: raw.topic ? String(raw.topic) : undefined,
    }));
  },
  async uploadLearningMaterial(payload: {
    lesson: string;
    title: string;
    file_type: string;
    file?: File | null;
    external_url?: string;
  }): Promise<Record<string, unknown>> {
    const form = new FormData();
    form.append('lesson', payload.lesson);
    form.append('title', payload.title);
    form.append('file_type', payload.file_type);
    if (payload.file) {
      form.append('file', payload.file);
      const kb = payload.file.size / 1024;
      form.append(
        'size_label',
        kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`
      );
    }
    if (payload.external_url?.trim()) {
      form.append('external_url', payload.external_url.trim());
    }
    const { data } = await apiClient.post(DRF_ENDPOINTS.lessons.materials, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async getCourseCurriculum(courseId: string): Promise<CourseModule[]> {
    if (USE_MOCK_API) return [];
    const { data } = await apiClient.get(DRF_ENDPOINTS.courses.curriculum(courseId));
    const modulesRaw = unwrapApiData<Array<Record<string, unknown>>>(data);
    if (!Array.isArray(modulesRaw)) return [];
    return modulesRaw.map((m, idx) => {
      const topics = Array.isArray(m.topics)
        ? (m.topics as Array<Record<string, unknown>>)
        : [];
      const lessons = topics.flatMap((t) =>
        (Array.isArray(t.lessons) ? (t.lessons as Array<Record<string, unknown>>) : []).map(
          (l) => ({
            id: String(l.id ?? ''),
            module_id: String(m.id ?? ''),
            title: String(l.title ?? ''),
            duration: `${Number(l.estimated_duration_minutes ?? 20)} mins`,
            video_placeholder_title: String(l.title ?? ''),
            summary: String(t.title ?? ''),
            content_blocks: [
              {
                heading: String(l.title ?? 'Lesson Overview'),
                body: `Topic: ${String(t.title ?? '')}. Select to load full lesson materials.`,
              },
            ],
            resources: [],
          })
        )
      );
      return {
        id: String(m.id ?? ''),
        course_id: String(m.course ?? courseId),
        title: String(m.title ?? `Module ${idx + 1}`),
        order: Number(m.order ?? idx + 1),
        lessons,
      };
    });
  },
  async getLessonDetail(lessonId: string): Promise<Record<string, unknown> | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.lessons.detail(lessonId));
    return unwrapApiData<Record<string, unknown>>(data);
  },
};

export const enrollmentService = {
  async listEnrollments(): Promise<Enrollment[]> {
    if (USE_MOCK_API) return INITIAL_ENROLLMENTS;
    const { data } = await apiClient.get(DRF_ENDPOINTS.enrollments.list);
    return unwrapPaginated<Record<string, unknown>>(data).map(mapEnrollmentFromApi);
  },
  async enroll(courseId: string, selectedLevel?: string): Promise<{ enrolled: boolean }> {
    if (USE_MOCK_API) return { enrolled: true };
    await apiClient.post(
      DRF_ENDPOINTS.courses.enroll(courseId),
      selectedLevel ? { selected_level: selectedLevel } : {}
    );
    return { enrolled: true };
  },
  async enrollStudentByAdmin(
    studentId: string,
    courseId: string,
    selectedLevel?: string
  ): Promise<Enrollment> {
    const { data } = await apiClient.post(DRF_ENDPOINTS.enrollments.list, {
      student: studentId,
      course: courseId,
      ...(selectedLevel ? { selected_level: selectedLevel } : {}),
    });
    return mapEnrollmentFromApi(unwrapApiData<Record<string, unknown>>(data));
  },
  async toggleLesson(_courseId: string, lessonId: string): Promise<Enrollment | void> {
    if (USE_MOCK_API) return;
    const { data } = await apiClient.post(DRF_ENDPOINTS.lessons.toggle(lessonId));
    const raw = unwrapApiData<Record<string, unknown>>(data);
    return mapEnrollmentFromApi(raw);
  },
  async decideEnrollment(
    enrollmentId: string,
    decision: 'approve' | 'reject',
    remarks = ''
  ): Promise<void> {
    if (USE_MOCK_API) return;
    const endpoint =
      decision === 'approve'
        ? DRF_ENDPOINTS.enrollments.approve(enrollmentId)
        : DRF_ENDPOINTS.enrollments.reject(enrollmentId);
    await apiClient.post(endpoint, remarks ? { remarks } : {});
  },
};

function mapAssignmentFromApi(raw: Record<string, unknown>): Assignment {
  return {
    id: String(raw.id ?? ''),
    title: String(raw.title ?? ''),
    course_id: String(raw.course ?? raw.course_id ?? ''),
    course_title: String(raw.course_title ?? ''),
    topic: String(raw.topic_label ?? raw.topic ?? 'Core Module'),
    difficulty: (raw.difficulty ?? 'Beginner') as Assignment['difficulty'],
    total_marks: Number(raw.total_marks ?? 100),
    duration_minutes: Number(raw.duration_minutes ?? 30),
    due_date: String(raw.deadline ?? raw.due_date ?? 'No deadline'),
    status: (raw.my_status ?? raw.status ?? 'pending') as Assignment['status'],
    instructions: Array.isArray(raw.instructions) ? (raw.instructions as string[]) : [],
    submission_rules: Array.isArray(raw.submission_rules)
      ? (raw.submission_rules as string[])
      : ['Work independently within the server timer.'],
    questions: Array.isArray(raw.questions) ? (raw.questions as AssessmentQuestion[]) : [],
    allow_retry: Number(raw.maximum_attempts ?? 1) > 1,
    score: raw.my_score !== undefined && raw.my_score !== null ? Number(raw.my_score) : undefined,
  };
}

function mapFinalExamFromApi(raw: Record<string, unknown>): FinalExam {
  const pubStatus = String(raw.publication_status ?? 'published');
  return {
    id: String(raw.id ?? ''),
    course_id: String(raw.course ?? raw.course_id ?? ''),
    course_title: String(raw.course_title ?? ''),
    title: String(raw.title ?? ''),
    eligible: Boolean(raw.eligible ?? true),
    available: pubStatus === 'published',
    total_questions: Number(raw.total_questions ?? 30),
    duration_minutes: Number(raw.duration_minutes ?? 90),
    total_marks: Number(raw.total_questions ?? 10) * Number(raw.marks_per_question ?? 10),
    pass_mark: Number(raw.pass_mark_percentage ?? raw.pass_mark ?? 70),
    instructions: Array.isArray(raw.instructions) ? (raw.instructions as string[]) : [],
    status: (raw.my_status ?? (pubStatus === 'published' ? 'available' : 'locked')) as FinalExam['status'],
    score: raw.my_score !== undefined && raw.my_score !== null ? Number(raw.my_score) : undefined,
    passed: raw.my_passed !== undefined ? Boolean(raw.my_passed) : undefined,
    questions: Array.isArray(raw.questions) ? (raw.questions as AssessmentQuestion[]) : [],
  };
}

export const assessmentService = {
  async listAssignments(): Promise<Assignment[]> {
    if (USE_MOCK_API) return INITIAL_ASSIGNMENTS;
    const { data } = await apiClient.get(DRF_ENDPOINTS.assignments.list);
    return unwrapPaginated<Record<string, unknown>>(data).map(mapAssignmentFromApi);
  },
  async createAssignment(assignment: Assignment): Promise<Assignment> {
    if (USE_MOCK_API) return assignment;
    const { data } = await apiClient.post(DRF_ENDPOINTS.assignments.list, {
      ...assignment,
      course: assignment.course_id,
    });
    return unwrapApiData<Assignment>(data);
  },
  async createStaffAssignment(payload: {
    title: string;
    course: string;
    topic_label: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    duration_minutes: number;
    total_marks: number;
    instructions: string;
    description?: string;
    deadline?: string;
    publication_status?: 'draft' | 'published';
  }): Promise<Record<string, unknown>> {
    const { data } = await apiClient.post(DRF_ENDPOINTS.assignments.list, {
      title: payload.title,
      course: payload.course,
      topic_label: payload.topic_label,
      difficulty: payload.difficulty,
      duration_minutes: payload.duration_minutes,
      total_marks: payload.total_marks,
      instructions: payload.instructions,
      description: payload.description ?? payload.instructions,
      publication_status: payload.publication_status ?? 'published',
      ...(payload.deadline ? { deadline: payload.deadline } : {}),
    });
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async toggleAssignmentRetry(id: string, allowRetry: boolean): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.patch(DRF_ENDPOINTS.assignments.detail(id), {
      maximum_attempts: allowRetry ? 3 : 1,
    });
  },
  async startAssignment(assignmentId: string): Promise<Record<string, unknown>> {
    if (USE_MOCK_API) return {};
    const { data } = await apiClient.post(DRF_ENDPOINTS.assignments.start(assignmentId));
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async saveAssignmentAnswer(
    attemptId: string,
    payload: { question_id: string; selected_option_id?: string; text_answer?: string; submitted_code?: string }
  ): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(DRF_ENDPOINTS.assignments.saveAnswer(attemptId), payload);
  },
  async submitAttemptAnswers(
    attemptId: string,
    answers: Record<string, string>
  ): Promise<{ score?: number; percentage?: number; passed?: boolean }> {
    if (USE_MOCK_API) return {};
    const { data } = await apiClient.post(
      DRF_ENDPOINTS.assignments.submitAttempt(attemptId),
      { answers }
    );
    return unwrapApiData(data);
  },
  async submitAssignment(
    id: string,
    answers: Record<string, string>,
    score?: number
  ): Promise<{ score: number }> {
    if (USE_MOCK_API) return { score: score ?? 85 };
    const started = await assessmentService.startAssignment(id);
    const attemptId = String(started.id ?? started.attempt_id ?? id);
    const { data } = await apiClient.post(DRF_ENDPOINTS.assignments.submitAttempt(attemptId), {
      answers,
    });
    const inner = unwrapApiData<{ score?: number }>(data);
    return { score: Number(inner.score ?? score ?? 0) };
  },
  async listFinalExams(): Promise<FinalExam[]> {
    if (USE_MOCK_API) return INITIAL_EXAMS;
    const { data } = await apiClient.get(DRF_ENDPOINTS.exams.list);
    return unwrapPaginated<Record<string, unknown>>(data).map(mapFinalExamFromApi);
  },
  async createFinalExam(exam: FinalExam): Promise<FinalExam> {
    if (USE_MOCK_API) return exam;
    const { data } = await apiClient.post(DRF_ENDPOINTS.exams.list, {
      ...exam,
      course: exam.course_id,
    });
    return unwrapApiData<FinalExam>(data);
  },
  async createStaffExam(payload: {
    course: string;
    title: string;
    description?: string;
    instructions?: string;
    total_questions: number;
    duration_minutes: number;
    pass_mark_percentage: number;
    publication_status?: 'draft' | 'published';
  }): Promise<Record<string, unknown>> {
    const { data } = await apiClient.post(DRF_ENDPOINTS.exams.list, {
      course: payload.course,
      title: payload.title,
      description: payload.description ?? payload.instructions ?? '',
      instructions:
        payload.instructions ??
        'Complete all examination questions within the allotted time before submitting.',
      total_questions: payload.total_questions,
      duration_minutes: payload.duration_minutes,
      pass_mark_percentage: payload.pass_mark_percentage,
      publication_status: payload.publication_status ?? 'published',
    });
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async toggleExamAvailability(id: string, available: boolean): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.patch(DRF_ENDPOINTS.exams.detail(id), {
      publication_status: available ? 'published' : 'draft',
    });
  },
  async startFinalExam(id: string): Promise<Record<string, unknown>> {
    if (USE_MOCK_API) return {};
    const { data } = await apiClient.post(DRF_ENDPOINTS.exams.start(id));
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async saveExamAnswer(
    attemptId: string,
    payload: { question_id: string; selected_option_id?: string; text_answer?: string; submitted_code?: string }
  ): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(DRF_ENDPOINTS.exams.saveAnswer(attemptId), payload);
  },
  async submitExamAttempt(
    attemptId: string,
    answers: Record<string, string>
  ): Promise<Record<string, unknown>> {
    if (USE_MOCK_API) return {};
    const { data } = await apiClient.post(DRF_ENDPOINTS.exams.submitAttempt(attemptId), {
      answers,
    });
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async submitFinalExam(id: string, score: number): Promise<FinalExam | void> {
    if (USE_MOCK_API) return;
    const { data: startRaw } = await apiClient.post(DRF_ENDPOINTS.exams.start(id));
    const started = unwrapApiData<{ id?: string }>(startRaw);
    const attemptId = String(started.id ?? id);
    const { data } = await apiClient.post(DRF_ENDPOINTS.exams.submitAttempt(attemptId), {
      score,
    });
    return unwrapApiData<FinalExam>(data);
  },
  async listQuestionBank(): Promise<Array<AssessmentQuestion & { course: string }>> {
    if (USE_MOCK_API) return [];
    const { data } = await apiClient.get(DRF_ENDPOINTS.questionBank.list);
    return unwrapPaginated<AssessmentQuestion & { course: string }>(data);
  },
  async createQuestionBankItem(
    q: AssessmentQuestion & { course: string }
  ): Promise<AssessmentQuestion & { course: string }> {
    if (USE_MOCK_API) return q;
    const { data } = await apiClient.post(DRF_ENDPOINTS.questionBank.list, q);
    return unwrapApiData<AssessmentQuestion & { course: string }>(data);
  },
  async generateAIQuestions(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (USE_MOCK_API) return {};
    const { data } = await apiClient.post(DRF_ENDPOINTS.ai.generateQuestions, payload);
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async approveQuestions(questionIds: string[]): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(DRF_ENDPOINTS.questionBank.approve, { question_ids: questionIds });
  },
  async listAssignmentAttempts(assignmentId: string): Promise<Array<Record<string, unknown>>> {
    if (USE_MOCK_API) return [];
    const { data } = await apiClient.get(DRF_ENDPOINTS.assignments.attempts(assignmentId));
    return unwrapPaginated<Record<string, unknown>>(data);
  },
  async getAttemptReview(attemptId: string): Promise<Record<string, unknown> | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.assignments.review(attemptId));
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async getExamReview(attemptId: string): Promise<Record<string, unknown> | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.exams.review(attemptId));
    return unwrapApiData<Record<string, unknown>>(data);
  },
};

export const gradingService = {
  async overrideGrade(
    gradeId: string,
    payload: {
      question: string;
      marks: number;
      reason: string;
      feedback?: string;
      release_after?: boolean;
    }
  ): Promise<Record<string, unknown>> {
    if (USE_MOCK_API) return {};
    const { data } = await apiClient.post(DRF_ENDPOINTS.grading.override(gradeId), payload);
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async releaseGrade(gradeId: string): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(DRF_ENDPOINTS.grading.release(gradeId));
  },
};

export const submissionService = {
  async listSubmissions(): Promise<StudentSubmissionRecord[]> {
    if (USE_MOCK_API) return INITIAL_SUBMISSIONS;
    const { data } = await apiClient.get(DRF_ENDPOINTS.submissions.list);
    return unwrapPaginated<StudentSubmissionRecord>(data);
  },
  async gradeSubmission(
    id: string,
    score: number,
    feedback: string
  ): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(DRF_ENDPOINTS.submissions.grade(id), {
      score,
      remarks: feedback,
    });
  },
};

export const certificateService = {
  async listCertificates(): Promise<CertificateRecord[]> {
    if (USE_MOCK_API) return INITIAL_CERTIFICATES;
    const { data } = await apiClient.get(DRF_ENDPOINTS.certificates.list);
    return unwrapPaginated<Record<string, unknown>>(data).map(mapCertificateFromApi);
  },
  async verifyByNumber(certNumber: string): Promise<CertificateRecord | null> {
    if (USE_MOCK_API) {
      const normalized = certNumber.trim().toUpperCase();
      return (
        INITIAL_CERTIFICATES.find(
          (c) =>
            c.certificate_number.toUpperCase() === normalized &&
            c.payment_status === 'approved'
        ) ?? null
      );
    }
    const { data } = await apiClient.get(DRF_ENDPOINTS.certificates.verify(certNumber));
    const inner = unwrapApiData<Record<string, unknown>>(data);
    if (!inner || !inner.valid || inner.status !== 'valid') return null;
    return {
      id: String(inner.certificate_id ?? ''),
      certificate_number: String(inner.certificate_id ?? certNumber),
      student_name: String(inner.student_name ?? ''),
      student_email: '',
      course_id: '',
      course_name: String(inner.course_title ?? ''),
      training_topics: [],
      completion_date: String(inner.completion_date ?? ''),
      eligible: true,
      course_completed: true,
      exam_passed: true,
      payment_status: 'approved',
      email_sent_status: 'sent',
      issuer_signatory: 'Oludare Micheal',
      issuer_role: 'Director of Engineering, TECH565 SPHERE SKILLS',
    };
  },
  async downloadCertificatePdf(certificateId: string): Promise<Blob | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get<Blob>(
      DRF_ENDPOINTS.certificates.download(certificateId),
      { responseType: 'blob' }
    );
    return data;
  },
  async updatePaymentStatus(
    paymentId: string,
    status: CertificatePaymentStatus,
    remarks = ''
  ): Promise<void> {
    if (USE_MOCK_API) return;
    if (status === 'approved') {
      await apiClient.post(DRF_ENDPOINTS.payments.adminApprove(paymentId), { remarks });
    } else if (status === 'rejected') {
      await apiClient.post(DRF_ENDPOINTS.payments.adminReject(paymentId), {
        remarks: remarks || 'Receipt verification rejected by administrator.',
      });
    }
  },
  async revokeCertificate(certId: string, reason: string): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(`/admin/certificates/${certId}/revoke/`, { reason });
  },
};

export const paymentService = {
  async listMyPayments(): Promise<Array<Record<string, unknown>>> {
    if (USE_MOCK_API) return [];
    const { data } = await apiClient.get(DRF_ENDPOINTS.payments.list);
    return unwrapApiData<Array<Record<string, unknown>>>(data);
  },
  async adminListPayments(statusFilter?: string): Promise<Array<Record<string, unknown>>> {
    if (USE_MOCK_API) return [];
    const url = statusFilter
      ? `${DRF_ENDPOINTS.payments.adminList}?status=${encodeURIComponent(statusFilter)}`
      : DRF_ENDPOINTS.payments.adminList;
    const { data } = await apiClient.get(url);
    return unwrapApiData<Array<Record<string, unknown>>>(data);
  },
  async adminGetSettings(): Promise<{ certificate_fee: string; bank_name: string; account_number: string; account_name: string } | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.payments.adminSettings);
    return unwrapApiData(data);
  },
  async adminUpdateSettings(certificateFee: string): Promise<{ certificate_fee: string } | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.patch(DRF_ENDPOINTS.payments.adminSettings, {
      certificate_fee: certificateFee,
    });
    return unwrapApiData(data);
  },
  async getSettings(): Promise<Record<string, unknown> | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.payments.settings);
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async initializeGatewayCheckout(payload: {
    gateway: 'paystack' | 'flutterwave';
    purpose: 'certificate' | 'course';
    course_id: string;
    callback_url?: string;
  }): Promise<{ gateway_checkout_url: string; gateway_reference: string }> {
    if (USE_MOCK_API) {
      return {
        gateway_checkout_url: '',
        gateway_reference: `MOCK-${payload.gateway.toUpperCase()}-${Date.now()}`,
      };
    }
    const { data } = await apiClient.post(DRF_ENDPOINTS.payments.checkout, payload);
    return unwrapApiData(data);
  },
  async createAndUploadReceipt(
    courseId: string,
    file: File,
    transactionReference = ''
  ): Promise<Record<string, unknown>> {
    if (USE_MOCK_API) return { status: 'under_review' };
    const { data: createdRaw } = await apiClient.post(
      DRF_ENDPOINTS.payments.createCertificate,
      { course_id: courseId, transaction_reference: transactionReference }
    );
    const created = unwrapApiData<{ id: string }>(createdRaw);
    const form = new FormData();
    form.append('receipt', file);
    if (transactionReference) {
      form.append('transaction_reference', transactionReference);
    }
    const { data: uploadedRaw } = await apiClient.post(
      DRF_ENDPOINTS.payments.uploadReceipt(created.id),
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return unwrapApiData<Record<string, unknown>>(uploadedRaw);
  },
  async createAndUploadCourseTuitionReceipt(
    courseId: string,
    file: File,
    transactionReference = ''
  ): Promise<Record<string, unknown>> {
    if (USE_MOCK_API) return { status: 'under_review' };
    const { data: createdRaw } = await apiClient.post(
      DRF_ENDPOINTS.payments.createCourse,
      { course_id: courseId, transaction_reference: transactionReference }
    );
    const created = unwrapApiData<{ id: string }>(createdRaw);
    return paymentService.uploadReceiptForPayment(created.id, file, transactionReference);
  },
  async uploadReceiptForPayment(
    paymentId: string,
    file: File,
    transactionReference = ''
  ): Promise<Record<string, unknown>> {
    if (USE_MOCK_API) return { status: 'under_review' };
    const form = new FormData();
    form.append('receipt', file);
    if (transactionReference) {
      form.append('transaction_reference', transactionReference);
    }
    const { data: uploadedRaw } = await apiClient.post(
      DRF_ENDPOINTS.payments.uploadReceipt(paymentId),
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return unwrapApiData<Record<string, unknown>>(uploadedRaw);
  },
};

export interface AttendanceItem {
  id: string;
  enrollment: string;
  student_id: string;
  student_name: string;
  student_email: string;
  course_id: string;
  course_title: string;
  session_date: string;
  session_title: string;
  status: 'scheduled' | 'present' | 'absent' | 'excused' | 'makeup_unlocked';
  notes: string;
  excuse_reason: string;
  excuse_status: 'none' | 'pending' | 'approved' | 'rejected';
  fee_required: boolean;
  makeup_fee_payment: string | null;
  payment_status: string;
  payment_amount: string | null;
}

export const attendanceService = {
  async list(enrollmentId?: string): Promise<AttendanceItem[]> {
    if (USE_MOCK_API) return [];
    const url = enrollmentId
      ? `${DRF_ENDPOINTS.attendance.list}?enrollment=${encodeURIComponent(enrollmentId)}`
      : DRF_ENDPOINTS.attendance.list;
    const { data } = await apiClient.get(url);
    return unwrapPaginated<AttendanceItem>(data);
  },
  async createSession(payload: {
    enrollment: string;
    session_date: string;
    session_title: string;
    status?: AttendanceItem['status'];
    notes?: string;
  }): Promise<AttendanceItem> {
    const { data } = await apiClient.post(DRF_ENDPOINTS.attendance.list, payload);
    return unwrapApiData<AttendanceItem>(data);
  },
  async updateRecord(
    id: string,
    payload: Partial<Pick<AttendanceItem, 'status' | 'notes' | 'session_date' | 'session_title'>>
  ): Promise<AttendanceItem> {
    const { data } = await apiClient.patch(DRF_ENDPOINTS.attendance.detail(id), payload);
    return unwrapApiData<AttendanceItem>(data);
  },
  async submitExcuse(id: string, reason: string): Promise<AttendanceItem> {
    const { data } = await apiClient.post(DRF_ENDPOINTS.attendance.excuse(id), { reason });
    return unwrapApiData<AttendanceItem>(data);
  },
  async reviewExcuse(
    id: string,
    decision: 'approve' | 'reject',
    notes = ''
  ): Promise<AttendanceItem> {
    const { data } = await apiClient.post(DRF_ENDPOINTS.attendance.reviewExcuse(id), {
      decision,
      notes,
    });
    return unwrapApiData<AttendanceItem>(data);
  },
  async updateTimetable(
    enrollmentId: string,
    payload: {
      timetable_start_date?: string | null;
      timetable_end_date?: string | null;
      timetable_notes?: string;
    }
  ): Promise<Record<string, unknown>> {
    const { data } = await apiClient.patch(
      DRF_ENDPOINTS.enrollments.timetable(enrollmentId),
      payload
    );
    return unwrapApiData<Record<string, unknown>>(data);
  },
};

export const notificationService = {
  async listNotifications(): Promise<NotificationItem[]> {
    if (USE_MOCK_API) return INITIAL_NOTIFICATIONS;
    const categoryMap: Record<string, NotificationItem['category']> = {
      enrollment: 'course',
      assignment: 'assignment',
      grade: 'assignment',
      examination: 'exam',
      certificate: 'certificate',
      payment: 'certificate',
    };
    const { data } = await apiClient.get(DRF_ENDPOINTS.notifications.list);
    return unwrapPaginated<Record<string, unknown>>(data).map((raw) => ({
      id: String(raw.id ?? ''),
      title: String(raw.title ?? ''),
      message: String(raw.message ?? ''),
      time: String(raw.created_at ?? 'Recently'),
      read: Boolean(raw.is_read),
      category: categoryMap[String(raw.notification_type ?? '')] ?? 'system',
    }));
  },
  async markRead(id: string): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(DRF_ENDPOINTS.notifications.markRead(id));
  },
  async markAllRead(): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(DRF_ENDPOINTS.notifications.markAllRead);
  },
  async sendToUser(payload: {
    recipient_id: string;
    title: string;
    message: string;
    notification_type?: 'enrollment' | 'assignment' | 'grade' | 'examination' | 'certificate' | 'payment' | 'system';
    send_email?: boolean;
  }): Promise<{ sent_count: number }> {
    if (USE_MOCK_API) return { sent_count: 1 };
    const { data } = await apiClient.post(DRF_ENDPOINTS.notifications.broadcast, {
      recipient_id: payload.recipient_id,
      title: payload.title,
      message: payload.message,
      notification_type: payload.notification_type ?? 'enrollment',
      send_email: payload.send_email ?? true,
    });
    return unwrapApiData<{ sent_count: number }>(data);
  },
  async broadcast(payload: {
    title: string;
    message: string;
    notification_type?: 'enrollment' | 'assignment' | 'grade' | 'examination' | 'certificate' | 'payment' | 'system';
    recipient_id?: string | null;
    course_id?: string | null;
    role?: 'student' | 'instructor' | 'admin' | null;
    send_email?: boolean;
  }): Promise<{ sent_count: number }> {
    if (USE_MOCK_API) return { sent_count: 1 };
    const body: Record<string, unknown> = {
      title: payload.title,
      message: payload.message,
      notification_type: payload.notification_type ?? 'system',
      send_email: payload.send_email ?? true,
    };
    if (payload.recipient_id) body.recipient_id = payload.recipient_id;
    if (payload.course_id) body.course_id = payload.course_id;
    if (payload.role) body.role = payload.role;
    const { data } = await apiClient.post(DRF_ENDPOINTS.notifications.broadcast, body);
    return unwrapApiData<{ sent_count: number }>(data);
  },
};

export const messagingService = {
  async listMessages(): Promise<MessageItem[]> {
    if (USE_MOCK_API) return INITIAL_MESSAGES;
    const { data } = await apiClient.get(DRF_ENDPOINTS.messaging.messages);
    const rows = unwrapApiData<Array<Record<string, unknown>>>(data);
    return rows.map((raw) => ({
      id: String(raw.conversation ?? raw.id ?? ''),
      sender_name: String(raw.sender_name ?? raw.sender_email ?? ''),
      sender_role: String(raw.sender_role ?? 'user'),
      subject: String(raw.subject ?? 'Direct Message'),
      preview: String(raw.body ?? '').slice(0, 80),
      body: String(raw.body ?? ''),
      timestamp: String(raw.created_at ?? 'Recently'),
      unread: !raw.is_read,
    }));
  },
  async sendMessage(payload: {
    recipient_id?: string;
    conversation_id?: string;
    course_id?: string;
    subject?: string;
    body: string;
  }): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.post(DRF_ENDPOINTS.messaging.messages, payload);
  },
};

export const contactService = {
  async submit(payload: {
    full_name: string;
    email: string;
    phone_number?: string;
    subject: string;
    message: string;
  }): Promise<{ submitted: boolean }> {
    if (USE_MOCK_API) return { submitted: true };
    await apiClient.post(DRF_ENDPOINTS.contact.submit, payload);
    return { submitted: true };
  },
  async adminList(): Promise<Array<Record<string, unknown>>> {
    if (USE_MOCK_API) return [];
    const { data } = await apiClient.get(DRF_ENDPOINTS.contact.adminList);
    return unwrapPaginated<Record<string, unknown>>(data);
  },
};

export const analyticsService = {
  async getAdminDashboard(): Promise<Record<string, unknown> | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.admin.dashboard);
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async getAdminAnalytics(): Promise<Record<string, unknown> | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.admin.analytics);
    return unwrapApiData<Record<string, unknown>>(data);
  },
};

export const siteSettingsService = {
  async getPublicSettings(): Promise<Record<string, unknown> | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.get(DRF_ENDPOINTS.siteSettings.public);
    return unwrapApiData<Record<string, unknown>>(data);
  },
  async updateAdminSettings(
    payload: Record<string, unknown>
  ): Promise<Record<string, unknown> | null> {
    if (USE_MOCK_API) return null;
    const { data } = await apiClient.patch(DRF_ENDPOINTS.siteSettings.admin, payload);
    return unwrapApiData<Record<string, unknown>>(data);
  },
};

export const adminCourseService = {
  async createCourse(course: Course): Promise<Course> {
    if (USE_MOCK_API) return course;
    const { data } = await apiClient.post(DRF_ENDPOINTS.admin.courses, {
      title: course.title,
      slug: course.slug,
      short_description: course.short_description,
      description: course.overview,
      difficulty_level: course.level,
      duration: course.duration,
      price_display: course.price,
      image_url: course.image_url,
      status: 'published',
    });
    return mapCourseFromApi(unwrapApiData<Record<string, unknown>>(data));
  },
  async updateCourse(course: Course): Promise<Course> {
    if (USE_MOCK_API) return course;
    const { data } = await apiClient.patch(`${DRF_ENDPOINTS.admin.courses}${course.id}/`, {
      title: course.title,
      short_description: course.short_description,
      description: course.overview,
      difficulty_level: course.level,
      duration: course.duration,
      price_display: course.price,
      image_url: course.image_url,
    });
    return mapCourseFromApi(unwrapApiData<Record<string, unknown>>(data));
  },
};

export const adminUserService = {
  async listUsers(role?: 'student' | 'instructor' | 'admin'): Promise<User[]> {
    if (USE_MOCK_API) return [];
    const results: User[] = [];
    let nextUrl: string | null = role
      ? `${DRF_ENDPOINTS.admin.users}?role=${encodeURIComponent(role)}`
      : DRF_ENDPOINTS.admin.users;
    let safetyCounter = 0;
    while (nextUrl && safetyCounter < 20) {
      safetyCounter += 1;
      const resp = await apiClient.get<unknown>(nextUrl);
      const payload: unknown = resp.data;
      results.push(...unwrapPaginated<User>(payload));
      const envelope =
        payload && typeof payload === 'object' && 'data' in payload
          ? (payload as { data?: { next?: string | null } }).data
          : (payload as { next?: string | null } | null);
      nextUrl = envelope?.next ?? null;
    }
    return results;
  },
  async createUser(payload: {
    first_name: string;
    last_name: string;
    email: string;
    phone_number?: string;
    role: 'student' | 'instructor' | 'admin';
    password?: string;
  }): Promise<User> {
    if (USE_MOCK_API) {
      return {
        id: `${payload.role}-${Date.now()}`,
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        phone_number: payload.phone_number,
        role: payload.role,
        joined_at: new Date().toISOString().split('T')[0],
        status: 'active',
        learning_preference: 'One-on-One Mentorship',
        enrolled_course_ids: payload.role === 'student' ? ['course-1'] : [],
      };
    }
    const { data } = await apiClient.post(DRF_ENDPOINTS.admin.users, payload);
    return unwrapApiData<User>(data);
  },
  async updateUser(
    id: string,
    updates: Partial<
      Pick<
        User,
        'first_name' | 'last_name' | 'phone_number' | 'role' | 'status' | 'learning_preference' | 'skill_level'
      >
    >
  ): Promise<User> {
    const { data } = await apiClient.patch(`${DRF_ENDPOINTS.admin.users}${id}/`, updates);
    return unwrapApiData<User>(data);
  },
  async updateUserStatus(id: string, status: User['status']): Promise<User | void> {
    if (USE_MOCK_API) return;
    const endpoint =
      status === 'active'
        ? DRF_ENDPOINTS.admin.userActivate(id)
        : DRF_ENDPOINTS.admin.userDeactivate(id);
    const { data } = await apiClient.post(endpoint);
    return unwrapApiData<User>(data);
  },
  async deleteUser(id: string): Promise<void> {
    if (USE_MOCK_API) return;
    await apiClient.delete(`${DRF_ENDPOINTS.admin.users}${id}/`);
  },
};
