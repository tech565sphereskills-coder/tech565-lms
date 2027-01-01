import React from 'react';
import {
  Bell,
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Database,
  FileCheck2,
  Inbox,
  LayoutDashboard,
  ListChecks,
  UserCircle,
  Users,
} from 'lucide-react';
import { PortalShell, SidebarNavItem } from '@/components/common/PortalShell';
import { usePlatform } from '@/context/PlatformContext';

export const InstructorLayout: React.FC = () => {
  const { submissions, notifications } = usePlatform();
  const pendingSubs = submissions.filter((s) => s.status === 'pending_review').length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const navItems: SidebarNavItem[] = [
    { label: 'Overview', to: '/instructor', icon: LayoutDashboard },
    { label: 'My Students', to: '/instructor/students', icon: Users },
    { label: 'Attendance & Timetable', to: '/instructor/attendance', icon: CalendarClock },
    { label: 'My Courses', to: '/instructor/courses', icon: BookOpen },
    { label: 'Course Curriculum', to: '/instructor/curriculum', icon: ListChecks },
    { label: 'Lessons', to: '/instructor/lessons', icon: BookMarked },
    { label: 'Assignments', to: '/instructor/assignments', icon: ClipboardCheck },
    { label: 'Question Bank', to: '/instructor/question-bank', icon: Database },
    { label: 'Submissions', to: '/instructor/submissions', icon: Inbox, badge: pendingSubs },
    { label: 'Grading', to: '/instructor/grading', icon: CheckSquare },
    { label: 'Examination Results', to: '/instructor/exam-results', icon: FileCheck2 },
    { label: 'Notifications', to: '/instructor/notifications', icon: Bell, badge: unreadNotifs },
    { label: 'Profile', to: '/instructor/profile', icon: UserCircle },
  ];

  return (
    <PortalShell
      portalName="Instructor Portal"
      role="instructor"
      navItems={navItems}
      notificationsPath="/instructor/notifications"
    />
  );
};
