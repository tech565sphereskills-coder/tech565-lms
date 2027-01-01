import React from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  CheckSquare,
  ClipboardCheck,
  FileCheck2,
  FileText,
  FolderDown,
  GraduationCap,
  History,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Settings,
  UserCircle,
} from 'lucide-react';
import { PortalShell, SidebarNavItem } from '@/components/common/PortalShell';
import { usePlatform } from '@/context/PlatformContext';

export const StudentLayout: React.FC = () => {
  const { notifications, assignments } = usePlatform();
  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const pendingAsg = assignments.filter((a) => a.status === 'pending').length;

  const navItems: SidebarNavItem[] = [
    { label: 'Overview', to: '/student', icon: LayoutDashboard },
    { label: 'My Courses', to: '/student/courses', icon: BookOpen },
    { label: 'Course Curriculum', to: '/student/curriculum', icon: ListChecks },
    { label: 'Lessons', to: '/student/lessons', icon: BookMarked },
    { label: 'Learning Materials', to: '/student/materials', icon: FolderDown },
    {
      label: 'Assignments',
      to: '/student/assignments',
      icon: ClipboardCheck,
      badge: pendingAsg,
    },
    {
      label: 'Assignment History',
      to: '/student/assignment-history',
      icon: History,
    },
    {
      label: 'Assignment Reviews',
      to: '/student/assignment-reviews',
      icon: CheckSquare,
    },
    {
      label: 'Final Examinations',
      to: '/student/exams',
      icon: GraduationCap,
    },
    {
      label: 'Examination Results',
      to: '/student/exam-results',
      icon: FileCheck2,
    },
    { label: 'My Progress', to: '/student/progress', icon: BarChart3 },
    { label: 'Certificates', to: '/student/certificates', icon: Award },
    {
      label: 'Notifications',
      to: '/student/notifications',
      icon: Bell,
      badge: unreadNotifs,
    },
    { label: 'Messages', to: '/student/messages', icon: MessageSquare },
    { label: 'My Profile', to: '/student/profile', icon: UserCircle },
    { label: 'Settings', to: '/student/settings', icon: Settings },
  ];

  return (
    <PortalShell
      portalName="Student Portal"
      role="student"
      navItems={navItems}
      notificationsPath="/student/notifications"
    />
  );
};
