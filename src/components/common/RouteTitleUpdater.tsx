import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { COURSES } from '@/data/courses';

export const RouteTitleUpdater: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const base = 'TECH565 SPHERE SKILLS';
    if (pathname === '/') {
      document.title = `${base} | Technology Learning & Assessment Platform`;
    } else if (pathname === '/courses') {
      document.title = `All Courses | ${base}`;
    } else if (pathname.startsWith('/courses/')) {
      const slug = pathname.replace('/courses/', '');
      const course = COURSES.find((c) => c.slug === slug);
      document.title = course ? `${course.title} | ${base}` : `Course | ${base}`;
    } else if (pathname === '/verify-certificate') {
      document.title = `Verify Certificate | ${base}`;
    } else if (pathname === '/contact') {
      document.title = `Contact Us | ${base}`;
    } else if (pathname.startsWith('/student')) {
      document.title = `Student Portal | ${base}`;
    } else if (pathname.startsWith('/instructor')) {
      document.title = `Instructor Portal | ${base}`;
    } else if (pathname.startsWith('/admin')) {
      document.title = `Admin Console | ${base}`;
    } else if (pathname === '/login') {
      document.title = `Login | ${base}`;
    } else if (pathname === '/register') {
      document.title = `Register | ${base}`;
    } else {
      document.title = base;
    }
  }, [pathname]);

  return null;
};
