import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/context/AuthContext';
import { PlatformProvider } from '@/context/PlatformContext';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { PageLoader } from '@/components/common/PageLoader';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { RouteTitleUpdater } from '@/components/common/RouteTitleUpdater';

import { PublicLayout } from '@/layouts/PublicLayout';

// Eagerly loaded landing & core public pages for crisp initial load
import { HomePage } from '@/pages/public/HomePage';
import { CoursesCatalogPage } from '@/pages/public/CoursesCatalogPage';
import { CourseDetailPage } from '@/pages/public/CourseDetailPage';

// Lazy-loaded routes & dashboards for optimal code splitting
const VerifyCertificatePage = lazy(() =>
  import('@/pages/public/VerifyCertificatePage').then((m) => ({
    default: m.VerifyCertificatePage,
  }))
);
const ContactPage = lazy(() =>
  import('@/pages/public/ContactPage').then((m) => ({
    default: m.ContactPage,
  }))
);
const AttendancePolicyPage = lazy(() =>
  import('@/pages/public/AttendancePolicyPage').then((m) => ({
    default: m.AttendancePolicyPage,
  }))
);
const TermsOfServicePage = lazy(() =>
  import('@/pages/public/LegalPolicyPages').then((m) => ({
    default: m.TermsOfServicePage,
  }))
);
const PrivacyPolicyPage = lazy(() =>
  import('@/pages/public/LegalPolicyPages').then((m) => ({
    default: m.PrivacyPolicyPage,
  }))
);
const RefundPolicyPage = lazy(() =>
  import('@/pages/public/LegalPolicyPages').then((m) => ({
    default: m.RefundPolicyPage,
  }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/public/NotFoundPage').then((m) => ({
    default: m.NotFoundPage,
  }))
);

const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const VerifyEmailPage = lazy(() =>
  import('@/pages/auth/VerifyEmailPage').then((m) => ({
    default: m.VerifyEmailPage,
  }))
);
const RegistrationSuccessPage = lazy(() =>
  import('@/pages/auth/RegistrationSuccessPage').then((m) => ({
    default: m.RegistrationSuccessPage,
  }))
);

const StudentLayout = lazy(() =>
  import('@/layouts/StudentLayout').then((m) => ({ default: m.StudentLayout }))
);
const InstructorLayout = lazy(() =>
  import('@/layouts/InstructorLayout').then((m) => ({
    default: m.InstructorLayout,
  }))
);
const AdminLayout = lazy(() =>
  import('@/layouts/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);

const StudentOverviewPage = lazy(() =>
  import('@/pages/student/StudentOverviewPage').then((m) => ({
    default: m.StudentOverviewPage,
  }))
);
const StudentCoursesPage = lazy(() =>
  import('@/pages/student/StudentCoursesPage').then((m) => ({
    default: m.StudentCoursesPage,
  }))
);
const StudentCourseDetailsPage = lazy(() =>
  import('@/pages/student/StudentCourseDetailsPage').then((m) => ({
    default: m.StudentCourseDetailsPage,
  }))
);
const StudentLessonPage = lazy(() =>
  import('@/pages/student/StudentLessonPage').then((m) => ({
    default: m.StudentLessonPage,
  }))
);
const StudentAssignmentsPage = lazy(() =>
  import('@/pages/student/StudentAssignmentsPage').then((m) => ({
    default: m.StudentAssignmentsPage,
  }))
);
const StudentAssessmentRunnerPage = lazy(() =>
  import('@/pages/student/StudentAssessmentRunnerPage').then((m) => ({
    default: m.StudentAssessmentRunnerPage,
  }))
);
const StudentFinalExamsPage = lazy(() =>
  import('@/pages/student/StudentFinalExamsPage').then((m) => ({
    default: m.StudentFinalExamsPage,
  }))
);
const StudentCertificatesPage = lazy(() =>
  import('@/pages/student/StudentCertificatesPage').then((m) => ({
    default: m.StudentCertificatesPage,
  }))
);
const StudentCurriculumPage = lazy(() =>
  import('@/pages/student/StudentExtrasPages').then((m) => ({
    default: m.StudentCurriculumPage,
  }))
);
const StudentMaterialsPage = lazy(() =>
  import('@/pages/student/StudentExtrasPages').then((m) => ({
    default: m.StudentMaterialsPage,
  }))
);
const StudentProgressPage = lazy(() =>
  import('@/pages/student/StudentExtrasPages').then((m) => ({
    default: m.StudentProgressPage,
  }))
);
const StudentNotificationsPage = lazy(() =>
  import('@/pages/student/StudentExtrasPages').then((m) => ({
    default: m.StudentNotificationsPage,
  }))
);
const StudentMessagesPage = lazy(() =>
  import('@/pages/student/StudentExtrasPages').then((m) => ({
    default: m.StudentMessagesPage,
  }))
);
const StudentProfilePage = lazy(() =>
  import('@/pages/student/StudentExtrasPages').then((m) => ({
    default: m.StudentProfilePage,
  }))
);
const StudentSettingsPage = lazy(() =>
  import('@/pages/student/StudentExtrasPages').then((m) => ({
    default: m.StudentSettingsPage,
  }))
);

const InstructorOverviewPage = lazy(() =>
  import('@/pages/instructor/InstructorPages').then((m) => ({
    default: m.InstructorOverviewPage,
  }))
);
const InstructorStudentsPage = lazy(() =>
  import('@/pages/instructor/InstructorPages').then((m) => ({
    default: m.InstructorStudentsPage,
  }))
);
const InstructorCourseMaterialsPage = lazy(() =>
  import('@/pages/instructor/InstructorPages').then((m) => ({
    default: m.InstructorCourseMaterialsPage,
  }))
);
const InstructorQuestionBankPage = lazy(() =>
  import('@/pages/instructor/InstructorPages').then((m) => ({
    default: m.InstructorQuestionBankPage,
  }))
);
const InstructorSubmissionsGradingPage = lazy(() =>
  import('@/pages/instructor/InstructorPages').then((m) => ({
    default: m.InstructorSubmissionsGradingPage,
  }))
);

const AdminNotificationsPage = lazy(() =>
  import('@/pages/admin/AdminNotificationsPage').then((m) => ({
    default: m.AdminNotificationsPage,
  }))
);
const AdminAttendancePage = lazy(() =>
  import('@/pages/admin/AdminAttendancePage').then((m) => ({
    default: m.AdminAttendancePage,
  }))
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({
    default: m.AdminOverviewPage,
  }))
);
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({
    default: m.AdminAnalyticsPage,
  }))
);
const AdminDataTablePage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({
    default: m.AdminDataTablePage,
  }))
);
const AdminPaymentVerificationPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({
    default: m.AdminPaymentVerificationPage,
  }))
);
const AdminCmsAndSettingsPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({
    default: m.AdminCmsAndSettingsPage,
  }))
);
const AiAssessmentStudioPage = lazy(() =>
  import('@/pages/admin/AiAssessmentStudioPage').then((m) => ({
    default: m.AiAssessmentStudioPage,
  }))
);
const AdminAssignmentManagementPage = lazy(() =>
  import('@/pages/admin/AdminManagementPages').then((m) => ({
    default: m.AdminAssignmentManagementPage,
  }))
);
const AdminExamManagementPage = lazy(() =>
  import('@/pages/admin/AdminManagementPages').then((m) => ({
    default: m.AdminExamManagementPage,
  }))
);
const AdminCertificateRegistryPage = lazy(() =>
  import('@/pages/admin/AdminManagementPages').then((m) => ({
    default: m.AdminCertificateRegistryPage,
  }))
);

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PlatformProvider>
          <BrowserRouter
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
          >
            <RouteTitleUpdater />
            <Toaster position="top-right" richColors />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public Website */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/courses" element={<CoursesCatalogPage />} />
                  <Route path="/courses/:slug" element={<CourseDetailPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route
                    path="/verify-certificate"
                    element={<VerifyCertificatePage />}
                  />
                  <Route
                    path="/attendance-policy"
                    element={<AttendancePolicyPage />}
                  />
                  <Route path="/terms" element={<TermsOfServicePage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/refund-policy" element={<RefundPolicyPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Authentication Pages */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/forgot-password"
                  element={<ForgotPasswordPage />}
                />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route
                  path="/registration-success"
                  element={<RegistrationSuccessPage />}
                />

                {/* Student Dashboard */}
                <Route
                  path="/student"
                  element={
                    <ProtectedRoute allowedRoles={['student', 'admin']}>
                      <StudentLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<StudentOverviewPage />} />
                  <Route path="courses" element={<StudentCoursesPage />} />
                  <Route
                    path="courses/:courseId"
                    element={<StudentCourseDetailsPage />}
                  />
                  <Route path="curriculum" element={<StudentCurriculumPage />} />
                  <Route path="lessons" element={<StudentLessonPage />} />
                  <Route path="materials" element={<StudentMaterialsPage />} />
                  <Route
                    path="assignments"
                    element={<StudentAssignmentsPage mode="all" />}
                  />
                  <Route
                    path="assignment-history"
                    element={<StudentAssignmentsPage mode="history" />}
                  />
                  <Route
                    path="assignment-reviews"
                    element={<StudentAssignmentsPage mode="reviews" />}
                  />
                  <Route
                    path="assignments/:assignmentId/instructions"
                    element={
                      <StudentAssessmentRunnerPage phase="instructions" />
                    }
                  />
                  <Route
                    path="assignments/:assignmentId/take"
                    element={<StudentAssessmentRunnerPage phase="exam" />}
                  />
                  <Route
                    path="assignments/:assignmentId/review"
                    element={<StudentAssessmentRunnerPage phase="review" />}
                  />
                  <Route path="exams" element={<StudentFinalExamsPage />} />
                  <Route
                    path="exam-results"
                    element={<StudentFinalExamsPage resultsOnly />}
                  />
                  <Route path="progress" element={<StudentProgressPage />} />
                  <Route
                    path="certificates"
                    element={<StudentCertificatesPage />}
                  />
                  <Route
                    path="notifications"
                    element={<StudentNotificationsPage />}
                  />
                  <Route path="messages" element={<StudentMessagesPage />} />
                  <Route path="profile" element={<StudentProfilePage />} />
                  <Route path="settings" element={<StudentSettingsPage />} />
                </Route>

                {/* Instructor Dashboard */}
                <Route
                  path="/instructor"
                  element={
                    <ProtectedRoute allowedRoles={['instructor', 'admin']}>
                      <InstructorLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<InstructorOverviewPage />} />
                  <Route path="students" element={<InstructorStudentsPage />} />
                  <Route path="attendance" element={<AdminAttendancePage />} />
                  <Route
                    path="courses"
                    element={
                      <InstructorCourseMaterialsPage section="My Courses" />
                    }
                  />
                  <Route
                    path="curriculum"
                    element={
                      <InstructorCourseMaterialsPage section="Course Curriculum" />
                    }
                  />
                  <Route
                    path="lessons"
                    element={
                      <InstructorCourseMaterialsPage section="Lessons" />
                    }
                  />
                  <Route
                    path="assignments"
                    element={<AiAssessmentStudioPage />}
                  />
                  <Route
                    path="question-bank"
                    element={<InstructorQuestionBankPage />}
                  />
                  <Route
                    path="submissions"
                    element={
                      <InstructorSubmissionsGradingPage mode="submissions" />
                    }
                  />
                  <Route
                    path="grading"
                    element={
                      <InstructorSubmissionsGradingPage mode="grading" />
                    }
                  />
                  <Route
                    path="exam-results"
                    element={<StudentFinalExamsPage resultsOnly />}
                  />
                  <Route
                    path="notifications"
                    element={<StudentNotificationsPage />}
                  />
                  <Route path="profile" element={<StudentProfilePage />} />
                </Route>

                {/* Administrator Login Portal */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Administrator Dashboard */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminOverviewPage />} />
                  <Route
                    path="students"
                    element={<AdminDataTablePage entity="students" />}
                  />
                  <Route
                    path="instructors"
                    element={<AdminDataTablePage entity="instructors" />}
                  />
                  <Route
                    path="courses"
                    element={<AdminDataTablePage entity="courses" />}
                  />
                  <Route
                    path="categories"
                    element={<AdminDataTablePage entity="categories" />}
                  />
                  <Route
                    path="curriculum"
                    element={
                      <InstructorCourseMaterialsPage section="Curriculum Management" />
                    }
                  />
                  <Route
                    path="lessons"
                    element={
                      <InstructorCourseMaterialsPage section="Lesson Management" />
                    }
                  />
                  <Route
                    path="assignments"
                    element={<AdminAssignmentManagementPage />}
                  />
                  <Route
                    path="ai-generator"
                    element={<AiAssessmentStudioPage />}
                  />
                  <Route
                    path="question-bank"
                    element={<InstructorQuestionBankPage />}
                  />
                  <Route
                    path="submissions"
                    element={
                      <InstructorSubmissionsGradingPage mode="submissions" />
                    }
                  />
                  <Route
                    path="grading"
                    element={
                      <InstructorSubmissionsGradingPage mode="grading" />
                    }
                  />
                  <Route
                    path="examinations"
                    element={<AdminExamManagementPage />}
                  />
                  <Route
                    path="exam-results"
                    element={<StudentFinalExamsPage resultsOnly />}
                  />
                  <Route
                    path="certificates"
                    element={<AdminCertificateRegistryPage />}
                  />
                  <Route
                    path="payment-verification"
                    element={<AdminPaymentVerificationPage />}
                  />
                  <Route
                    path="attendance"
                    element={<AdminAttendancePage />}
                  />
                  <Route
                    path="notifications"
                    element={<AdminNotificationsPage />}
                  />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route
                    path="cms"
                    element={
                      <AdminCmsAndSettingsPage title="Website Content Management" />
                    }
                  />
                  <Route
                    path="settings"
                    element={
                      <AdminCmsAndSettingsPage title="Platform Settings" />
                    }
                  />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </PlatformProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
