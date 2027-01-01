export type UserRole = 'student' | 'instructor' | 'admin';

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  role: UserRole;
  avatar_url?: string;
  learning_preference?: 'Self-Paced' | 'One-on-One Mentorship' | 'Hybrid Cohort';
  skill_level?: CourseLevel;
  is_verified?: boolean;
  enrolled_course_ids?: string[];
  joined_at: string;
  status: 'active' | 'inactive' | 'pending';
}

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CourseCategory =
  | 'Programming Languages'
  | 'Web Development'
  | 'Mobile Development'
  | 'Data Analytics'
  | 'Database Management'
  | 'Design & Creative Technology'
  | 'Other Technology Skills';

export interface PublicCourseModule {
  module: string;
  duration: string;
  topics: string[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  category: CourseCategory;
  level: CourseLevel;
  duration: string;
  price: string;
  short_description: string;
  overview: string;
  image_url: string;
  topics: string[];
  curriculum: PublicCourseModule[];
  instructor_name: string;
  instructor_title: string;
  total_lessons: number;
  is_programming?: boolean;
  default_language?: string;
}

export interface LessonResource {
  id: string;
  title: string;
  file_type: 'PDF' | 'ZIP' | 'Code' | 'Slides';
  size: string;
  url: string;
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  duration: string;
  video_placeholder_title: string;
  summary: string;
  content_blocks: {
    heading: string;
    body: string;
    code?: {
      language: string;
      snippet: string;
    };
  }[];
  resources: LessonResource[];
  completed?: boolean;
}

export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  order: number;
  lessons: Lesson[];
}

export interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  selected_level?: CourseLevel;
  progress_percentage: number;
  completed_topics: number;
  total_topics: number;
  completed_lesson_ids: string[];
  status: 'in_progress' | 'completed';
  last_accessed: string;
}

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_in_gap'
  | 'short_theory'
  | 'long_theory'
  | 'practical_programming'
  | 'debugging'
  | 'code_output'
  | 'code_analysis';

export interface AssessmentQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  marks: number;
  options?: string[];
  code_snippet?: string;
  starter_code?: string;
  language?: string;
  expected_answer: string;
  explanation: string;
  topic: string;
}

export type AssignmentStatus = 'pending' | 'in_progress' | 'submitted' | 'graded';

export interface Assignment {
  id: string;
  title: string;
  course_id: string;
  course_title: string;
  topic: string;
  difficulty: CourseLevel;
  total_marks: number;
  duration_minutes: number;
  due_date: string;
  status: AssignmentStatus;
  instructions: string[];
  submission_rules: string[];
  questions: AssessmentQuestion[];
  allow_retry?: boolean;
  score?: number;
  instructor_feedback?: string;
  recommended_revision_topics?: string[];
}

export interface FinalExam {
  id: string;
  course_id: string;
  course_title: string;
  title: string;
  eligible: boolean;
  available: boolean;
  total_questions: number;
  duration_minutes: number;
  total_marks: number;
  pass_mark: number;
  instructions: string[];
  status: 'locked' | 'available' | 'completed';
  score?: number;
  passed?: boolean;
  completed_at?: string;
  questions: AssessmentQuestion[];
}

export type CertificatePaymentStatus =
  | 'unpaid'
  | 'pending_verification'
  | 'approved'
  | 'rejected';

export interface CertificateRecord {
  id: string;
  certificate_number: string;
  student_name: string;
  student_email: string;
  course_id: string;
  course_name: string;
  training_topics: string[];
  completion_date: string;
  eligible: boolean;
  course_completed: boolean;
  exam_passed: boolean;
  payment_status: CertificatePaymentStatus;
  receipt_filename?: string;
  receipt_uploaded_at?: string;
  email_sent_status: 'not_sent' | 'queued' | 'sent';
  issuer_signatory: string;
  issuer_role: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  category: 'assignment' | 'exam' | 'certificate' | 'course' | 'system';
}

export interface MessageItem {
  id: string;
  sender_name: string;
  sender_role: string;
  subject: string;
  preview: string;
  body: string;
  timestamp: string;
  unread: boolean;
}

export interface StudentSubmissionRecord {
  id: string;
  student_id: string;
  student_name: string;
  course_title: string;
  assignment_title: string;
  submitted_at: string;
  score: number | null;
  total_marks: number;
  status: 'pending_review' | 'graded';
  ai_suggested_score?: number;
  ai_feedback?: string;
}
