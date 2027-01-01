import React from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Database,
  FileCheck2,
  FolderKanban,
  Globe,
  GraduationCap,
  Inbox,
  Landmark,
  LayoutDashboard,
  ListChecks,
  Settings,
  Sparkles,
  UserCog,
  Users,
} from 'lucide-react';
import { PortalShell, SidebarNavItem } from '@/components/common/PortalShell';
import { usePlatform } from '@/context/PlatformContext';

export const AdminLayout: React.FC = () => {
  const { students, certificates, submissions, notifications } = usePlatform();
  const pendingStudents = students.filter((s) => s.status === 'pending').length;
  const pendingPayments = certificates.filter(
    (c) => c.payment_status === 'pending_verification'
  ).length;
  const pendingSubs = submissions.filter((s) => s.status === 'pending_review').length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const navItems: SidebarNavItem[] = [
    { label: 'Dashboard Overview', to: '/admin', icon: LayoutDashboard },
    {
      label: 'Student Management',
      to: '/admin/students',
      icon: Users,
      badge: pendingStudents,
    },
    { label: 'Instructor Management', to: '/admin/instructors', icon: UserCog },
    { label: 'Course Management', to: '/admin/courses', icon: BookOpen },
    { label: 'Category Management', to: '/admin/categories', icon: FolderKanban },
    { label: 'Curriculum Management', to: '/admin/curriculum', icon: ListChecks },
    { label: 'Lesson Management', to: '/admin/lessons', icon: BookMarked },
    { label: 'Attendance & Timetable', to: '/admin/attendance', icon: CalendarClock },
    { label: 'Assignment Management', to: '/admin/assignments', icon: ClipboardCheck },
    { label: 'AI Question Generator', to: '/admin/ai-generator', icon: Sparkles },
    { label: 'Question Bank', to: '/admin/question-bank', icon: Database },
    { label: 'Submission Management', to: '/admin/submissions', icon: Inbox, badge: pendingSubs },
    { label: 'Grading Management', to: '/admin/grading', icon: CheckSquare },
    { label: 'Examination Management', to: '/admin/examinations', icon: GraduationCap },
    { label: 'Examination Results', to: '/admin/exam-results', icon: FileCheck2 },
    { label: 'Certificate Management', to: '/admin/certificates', icon: Award },
    {
      label: 'Certificate Payment Verification',
      to: '/admin/payment-verification',
      icon: Landmark,
      badge: pendingPayments,
    },
    { label: 'Notifications', to: '/admin/notifications', icon: Bell, badge: unreadNotifs },
    { label: 'Reports and Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Website Content Management', to: '/admin/cms', icon: Globe },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ];

  return (
    <PortalShell
      portalName="Administrator Console"
      role="admin"
      navItems={navItems}
      notificationsPath="/admin/notifications"
    />
  );
};
