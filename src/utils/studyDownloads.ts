import { getModulesForCourse } from '@/data/lmsData';
import { Course, CourseModule, LessonResource } from '@/types';

/**
 * Merges static/seeded course modules with any instructor-created modules
 * persisted in PlatformContext so students see newly published curriculum.
 */
export function getMergedModulesForCourse(
  course: Course,
  customModules: CourseModule[]
): CourseModule[] {
  const baseModules = getModulesForCourse(course);
  const additions = customModules
    .filter((m) => m.course_id === course.id)
    .sort((a, b) => a.order - b.order);
  return [...baseModules, ...additions];
}

/**
 * Generates and downloads a real study guide / starter file for a lesson resource
 * when running in standalone frontend mode (or triggers CDN download when URL is remote).
 */
export function downloadStudyResource(
  resource: LessonResource,
  courseTitle: string,
  lessonTitle?: string,
  summary?: string
): string {
  const ext =
    resource.file_type === 'Code'
      ? 'txt'
      : resource.file_type === 'Slides'
      ? 'md'
      : 'txt';
  const safeSlug = resource.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = `${safeSlug || 'tech565-resource'}.${ext}`;

  const content = [
    '============================================================',
    'TECH565 SPHERE SKILLS — OFFICIAL STUDY RESOURCE PACK',
    '============================================================',
    `Course:   ${courseTitle}`,
    lessonTitle ? `Lesson:   ${lessonTitle}` : null,
    `Resource: ${resource.title} (${resource.file_type} • ${resource.size})`,
    `Exported: ${new Date().toISOString()}`,
    '------------------------------------------------------------',
    summary ? `\nLesson Summary:\n${summary}\n` : '',
    'Key Action Checklist:',
    '1. Review the core architecture concepts covered in this module.',
    '2. Run and modify the starter code examples inside the lab editor.',
    '3. Complete the related continuous assessment before the final exam.',
    '------------------------------------------------------------',
    'Support: tech565sphereskills@gmail.com | WhatsApp: +2348103273004',
  ]
    .filter(Boolean)
    .join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return filename;
}
