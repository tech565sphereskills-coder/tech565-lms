import {
  Assignment,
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

export const DEMO_USERS: Record<'student' | 'instructor' | 'admin', User> = {
  student: {
    id: 'stu-101',
    first_name: 'Chiamaka',
    last_name: 'Okafor',
    email: 'chiamaka.okafor@tech565.edu',
    phone_number: '+234 803 555 0142',
    role: 'student',
    learning_preference: 'One-on-One Mentorship',
    enrolled_course_ids: ['course-1', 'course-15', 'course-34'],
    joined_at: '2026-09-12',
    status: 'active',
  },
  instructor: {
    id: 'inst-201',
    first_name: 'Daniel',
    last_name: 'Adeyemi',
    email: 'daniel.adeyemi@tech565.com',
    phone_number: '+234 809 555 0199',
    role: 'instructor',
    enrolled_course_ids: ['course-1', 'course-20', 'course-15'],
    joined_at: '2025-02-10',
    status: 'active',
  },
  admin: {
    id: 'adm-001',
    first_name: 'Micheal',
    last_name: 'Eze',
    email: 'admin@tech565sphereskills.com',
    phone_number: '+234 810 327 3004',
    role: 'admin',
    joined_at: '2024-01-15',
    status: 'active',
  },
};

export const INITIAL_ENROLLMENTS: Enrollment[] = [
  {
    id: 'enr-1',
    student_id: 'stu-101',
    course_id: 'course-1', // Python
    progress_percentage: 75,
    completed_topics: 3,
    total_topics: 4,
    completed_lesson_ids: ['les-1', 'les-2', 'les-3'],
    status: 'in_progress',
    last_accessed: '2 hours ago',
  },
  {
    id: 'enr-2',
    student_id: 'stu-101',
    course_id: 'course-15', // React.js
    progress_percentage: 100,
    completed_topics: 4,
    total_topics: 4,
    completed_lesson_ids: ['les-4', 'les-5', 'les-6'],
    status: 'completed',
    last_accessed: 'Yesterday',
  },
  {
    id: 'enr-3',
    student_id: 'stu-101',
    course_id: 'course-34', // SQL
    progress_percentage: 40,
    completed_topics: 2,
    total_topics: 5,
    completed_lesson_ids: ['les-7'],
    status: 'in_progress',
    last_accessed: '3 days ago',
  },
];

export const COURSE_MODULES: CourseModule[] = [
  {
    id: 'mod-1',
    course_id: 'course-1',
    title: 'Module 1: Python Core Foundations & Control Flow',
    order: 1,
    lessons: [
      {
        id: 'les-1',
        module_id: 'mod-1',
        title: 'Variables, Types & Clean Pythonic Input/Output',
        duration: '24 mins',
        video_placeholder_title: 'HD Lesson 1.1 — Python Environment & Data Types',
        summary:
          'Understand dynamic typing, memory references, f-strings, and clean user input validation in Python 3.12+.',
        content_blocks: [
          {
            heading: 'Understanding Python Variables & Type Hints',
            body: 'Although Python is dynamically typed, modern production codebases use type annotations to improve clarity and tooling support. Every variable points to an object in memory.',
            code: {
              language: 'python',
              snippet: `def calculate_grade(score: float, max_score: float = 100.0) -> str:
    percentage = (score / max_score) * 100
    if percentage >= 70:
        return f"Distinction ({percentage:.1f}%)"
    elif percentage >= 50:
        return f"Pass ({percentage:.1f}%)"
    return f"Needs Revision ({percentage:.1f}%)"

print(calculate_grade(86.5))`,
            },
          },
          {
            heading: 'Practical Takeaway',
            body: 'Always prefer f-strings for formatting and keep helper functions single-purpose with explicit return types.',
          },
        ],
        resources: [
          {
            id: 'res-1',
            title: 'Python 3.12 Syntax Cheat Sheet',
            file_type: 'PDF',
            size: '1.4 MB',
            url: '#resource-python-cheatsheet',
          },
          {
            id: 'res-2',
            title: 'Starter Exercise Files (.zip)',
            file_type: 'ZIP',
            size: '420 KB',
            url: '#resource-starter-zip',
          },
        ],
        completed: true,
      },
      {
        id: 'les-2',
        module_id: 'mod-1',
        title: 'Data Structures: Lists, Dictionaries & Comprehensions',
        duration: '32 mins',
        video_placeholder_title: 'HD Lesson 1.2 — Working with Collections',
        summary:
          'Write expressive, fast data transformations using Python lists, sets, dictionaries, and comprehensions.',
        content_blocks: [
          {
            heading: 'Dictionary Mapping & List Comprehensions',
            body: 'Dictionaries provide O(1) average lookup time, making them ideal for indexing student records, course catalogs, and frequency maps.',
            code: {
              language: 'python',
              snippet: `students = [
    {"name": "Chiamaka", "score": 92},
    {"name": "Tunde", "score": 68},
    {"name": "Aisha", "score": 85},
]

honors = [s["name"] for s in students if s["score"] >= 80]
score_map = {s["name"]: s["score"] for s in students}
print("Honors list:", honors)
print("Score lookup:", score_map.get("Chiamaka"))`,
            },
          },
        ],
        resources: [
          {
            id: 'res-3',
            title: 'Collections Lab Notebook',
            file_type: 'Code',
            size: '18 KB',
            url: '#resource-collections',
          },
        ],
        completed: true,
      },
    ],
  },
  {
    id: 'mod-2',
    course_id: 'course-1',
    title: 'Module 2: Functions, OOP & Error Handling',
    order: 2,
    lessons: [
      {
        id: 'les-3',
        module_id: 'mod-2',
        title: 'Object-Oriented Design & Dataclasses',
        duration: '38 mins',
        video_placeholder_title: 'HD Lesson 2.1 — Classes, Methods & Dataclasses',
        summary:
          'Model real-world systems cleanly with classes, encapsulation, and Python dataclasses.',
        content_blocks: [
          {
            heading: 'Building Clean Domain Models',
            body: 'Dataclasses eliminate boilerplate when representing structured entities such as Course enrollments or Assessments.',
            code: {
              language: 'python',
              snippet: `from dataclasses import dataclass

@dataclass
class CourseEnrollment:
    student_name: str
    course_title: str
    progress: int = 0

    def mark_complete(self) -> None:
        self.progress = 100

enrollment = CourseEnrollment("Chiamaka Okafor", "Python", 75)
print(enrollment)`,
            },
          },
        ],
        resources: [
          {
            id: 'res-4',
            title: 'OOP Architecture Slides',
            file_type: 'Slides',
            size: '2.8 MB',
            url: '#resource-oop-slides',
          },
        ],
        completed: true,
      },
      {
        id: 'les-4',
        module_id: 'mod-2',
        title: 'File I/O, JSON APIs & Exception Handling',
        duration: '29 mins',
        video_placeholder_title: 'HD Lesson 2.2 — Production Error Handling',
        summary:
          'Safely read/write files, parse JSON payloads, and handle runtime exceptions cleanly.',
        content_blocks: [
          {
            heading: 'Context Managers & Safe Parsing',
            body: 'Always use the `with` statement so file handles close automatically even when exceptions occur.',
            code: {
              language: 'python',
              snippet: `import json
from pathlib import Path

def load_config(path: str) -> dict:
    try:
        data = Path(path).read_text(encoding="utf-8")
        return json.loads(data)
    except FileNotFoundError:
        return {"mode": "default", "retries": 3}`,
            },
          },
        ],
        resources: [
          {
            id: 'res-5',
            title: 'JSON & Exception Practice Sheet',
            file_type: 'PDF',
            size: '950 KB',
            url: '#resource-json-pdf',
          },
        ],
        completed: false,
      },
    ],
  },
];

function getStarterSnippetForLanguage(course: Course): string {
  const lang = course.default_language || 'javascript';
  if (lang === 'sql') {
    return `SELECT c.title, COUNT(e.student_id) AS enrolled_students\nFROM courses c\nLEFT JOIN enrollments e ON e.course_id = c.id\nGROUP BY c.title\nORDER BY enrolled_students DESC;`;
  }
  if (lang === 'typescript' || lang === 'javascript') {
    return `export function CourseSummary({ title }: { title: string }) {\n  return \`Welcome to \${title} at TECH565 SPHERE SKILLS\`;\n}\nconsole.log(CourseSummary({ title: '${course.title}' }));`;
  }
  if (lang === 'dart') {
    return `void main() {\n  final course = '${course.title}';\n  print('Building cross-platform mastery with \$course');\n}`;
  }
  return `# ${course.title} Practical Example\ndef launch_module(track: str) -> str:\n    return f"TECH565 Active Track: {track}"\n\nprint(launch_module("${course.title}"))`;
}

export function getModulesForCourse(course: Course): CourseModule[] {
  if (course.id === 'course-1') return COURSE_MODULES;
  const lang = course.default_language || 'typescript';

  return [
    {
      id: `${course.id}-mod-1`,
      course_id: course.id,
      title: `Module 1: ${course.title} Foundations & Architecture`,
      order: 1,
      lessons: [
        {
          id: `${course.id}-les-1`,
          module_id: `${course.id}-mod-1`,
          title: `${course.topics[0] || course.title} — Core Principles`,
          duration: '26 mins',
          video_placeholder_title: `HD Lesson 1.1 — ${course.title} Setup & Core Workflow`,
          summary: `Build a solid foundation in ${course.title} (${course.level}) with clean architectural habits guided by ${course.instructor_name}.`,
          content_blocks: [
            {
              heading: `Core Concepts in ${course.title}`,
              body: course.overview,
              code: course.is_programming
                ? {
                    language: lang,
                    snippet: getStarterSnippetForLanguage(course),
                  }
                : undefined,
            },
          ],
          resources: [
            {
              id: `${course.id}-res-1`,
              title: `${course.title} Quick Reference Guide`,
              file_type: 'PDF',
              size: '1.2 MB',
              url: `#${course.slug}-guide`,
            },
          ],
          completed: true,
        },
        {
          id: `${course.id}-les-2`,
          module_id: `${course.id}-mod-1`,
          title: `${course.topics[1] || 'Applied Techniques'} — Hands-On Lab`,
          duration: '34 mins',
          video_placeholder_title: `HD Lesson 1.2 — ${course.title} Applied Practice`,
          summary: `Apply ${course.topics[1] || course.title} in real-world scenarios with structured exercises and mentor review checkpoints.`,
          content_blocks: [
            {
              heading: 'Practical Implementation Walkthrough',
              body: `Follow the step-by-step milestone guide for ${course.title} and verify your output against the rubric before proceeding to Module 2.`,
            },
          ],
          resources: [
            {
              id: `${course.id}-res-2`,
              title: `${course.title} Lab Starter Pack`,
              file_type: 'ZIP',
              size: '640 KB',
              url: `#${course.slug}-starter`,
            },
          ],
          completed: false,
        },
      ],
    },
    {
      id: `${course.id}-mod-2`,
      course_id: course.id,
      title: `Module 2: ${course.topics[2] || course.title} & Production Project`,
      order: 2,
      lessons: [
        {
          id: `${course.id}-les-3`,
          module_id: `${course.id}-mod-2`,
          title: `${course.topics[2] || 'Production Patterns'} & Best Practices`,
          duration: '38 mins',
          video_placeholder_title: `HD Lesson 2.1 — Production ${course.title}`,
          summary: `Scale your ${course.title} skills with maintainable patterns, testing, and capstone readiness.`,
          content_blocks: [
            {
              heading: 'Capstone Readiness Checklist',
              body: `Review ${course.topics.join(', ')} and complete your timed assessment to unlock the Final Certification Examination.`,
            },
          ],
          resources: [
            {
              id: `${course.id}-res-3`,
              title: `${course.title} Capstone Brief`,
              file_type: 'Slides',
              size: '2.1 MB',
              url: `#${course.slug}-capstone`,
            },
          ],
          completed: false,
        },
      ],
    },
  ];
}

export const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: 'asg-1',
    title: 'Python Functions, Loops & Debugging Assessment',
    course_id: 'course-1',
    course_title: 'Python',
    topic: 'Functions, Collections & Debugging',
    difficulty: 'Intermediate',
    total_marks: 100,
    duration_minutes: 30,
    due_date: '2026-12-18',
    status: 'pending',
    allow_retry: true,
    instructions: [
      'Read each question carefully before selecting or writing your answer.',
      'For coding and debugging tasks, write clean, valid Python 3 syntax inside the Monaco editor.',
      'Your progress is automatically saved every few seconds during the session.',
      'When the countdown timer reaches 00:00, your assignment is submitted automatically.',
    ],
    submission_rules: [
      'Do not refresh or close the browser tab once the assessment timer starts.',
      'All theory responses must be written in your own words.',
      'Minimum pass benchmark is 60% of total marks.',
    ],
    questions: [
      {
        id: 'q-1',
        type: 'multiple_choice',
        topic: 'Python Data Structures',
        prompt: 'Which Python collection guarantees unique elements and provides O(1) average membership checks?',
        marks: 10,
        options: ['list', 'tuple', 'set', 'deque'],
        expected_answer: 'set',
        explanation: 'A Python set is hash-table backed and stores only unique hashable items with O(1) average lookup.',
      },
      {
        id: 'q-2',
        type: 'true_false',
        topic: 'Mutabilty & Arguments',
        prompt: 'True or False: Using a mutable list as a default function argument (e.g. def add_item(items=[]):) creates a brand-new list on every function call.',
        marks: 10,
        options: ['True', 'False'],
        expected_answer: 'False',
        explanation: 'Default argument objects are evaluated once at function definition time, not on each call. Use None as default instead.',
      },
      {
        id: 'q-3',
        type: 'fill_in_gap',
        topic: 'Context Managers',
        prompt: 'Fill in the missing Python keyword used to ensure a file resource is automatically closed after a block finishes: `____ open("data.txt") as f:`',
        marks: 10,
        expected_answer: 'with',
        explanation: 'The `with` statement activates the context manager protocol (__enter__ and __exit__).',
      },
      {
        id: 'q-4',
        type: 'code_output',
        topic: 'Slicing & References',
        prompt: 'What is the exact output printed by the Python code below?',
        code_snippet: `nums = [2, 4, 6, 8]
copy_nums = nums[:]
copy_nums.append(10)
print(len(nums), len(copy_nums))`,
        marks: 15,
        expected_answer: '4 5',
        explanation: 'nums[:] creates a shallow copy, so appending 10 modifies copy_nums without altering nums.',
      },
      {
        id: 'q-5',
        type: 'short_theory',
        topic: 'Error Handling',
        prompt: 'Briefly explain the difference between `try/except` and `finally` in Python exception handling.',
        marks: 15,
        expected_answer: 'try/except catches and handles runtime errors, whereas finally always executes cleanup code regardless of whether an exception occurred.',
        explanation: 'The `finally` block runs unconditionally after `try` and `except`, making it reliable for releasing resources.',
      },
      {
        id: 'q-6',
        type: 'practical_programming',
        topic: 'Algorithmic Problem Solving',
        prompt: 'Write a Python function `summarize_scores(scores: list[int]) -> dict` that returns a dictionary containing `"highest"`, `"lowest"`, and `"average"` rounded to 2 decimal places. Handle empty lists gracefully.',
        language: 'python',
        starter_code: `def summarize_scores(scores: list[int]) -> dict:\n    # Write your solution below\n    pass\n`,
        marks: 20,
        expected_answer: `def summarize_scores(scores: list[int]) -> dict:\n    if not scores:\n        return {"highest": 0, "lowest": 0, "average": 0.0}\n    return {\n        "highest": max(scores),\n        "lowest": min(scores),\n        "average": round(sum(scores) / len(scores), 2),\n    }`,
        explanation: 'Checking for an empty list prevents ZeroDivisionError and ValueError on max()/min().',
      },
      {
        id: 'q-7',
        type: 'debugging',
        topic: 'Debugging Loops',
        prompt: 'The function below is supposed to return only even numbers from a list, but it skips elements when modifying the list while iterating. Fix the bug cleanly.',
        language: 'python',
        starter_code: `def get_evens(numbers):\n    for n in numbers:\n        if n % 2 != 0:\n            numbers.remove(n)\n    return numbers\n`,
        marks: 20,
        expected_answer: `def get_evens(numbers):\n    return [n for n in numbers if n % 2 == 0]`,
        explanation: 'Mutating a list while iterating shifts indices and skips items. Returning a new filtered list avoids side effects.',
      },
    ],
  },
  {
    id: 'asg-2',
    title: 'React Hooks, State Architecture & TypeScript Quiz',
    course_id: 'course-15',
    course_title: 'React.js',
    topic: 'Hooks & Component Composition',
    difficulty: 'Intermediate',
    total_marks: 60,
    duration_minutes: 25,
    due_date: '2026-12-10',
    status: 'graded',
    score: 54,
    allow_retry: true,
    instructor_feedback:
      'Strong grasp of state immutability and custom hook extraction. Review dependency arrays in useEffect to eliminate stale closure edge cases.',
    recommended_revision_topics: ['useEffect Cleanup Functions', 'Memoization with useMemo'],
    instructions: [
      'Review React 18 functional component patterns before starting.',
      'Practical snippets should follow TypeScript strict conventions.',
    ],
    submission_rules: ['Single submission graded with automated + instructor review.'],
    questions: [
      {
        id: 'rq-1',
        type: 'multiple_choice',
        topic: 'Hooks Rules',
        prompt: 'Where must React Hooks like `useState` and `useEffect` always be called?',
        marks: 20,
        options: [
          'At the top level of a React function component or custom hook',
          'Inside conditional `if` statements for performance',
          'Inside `try/catch` blocks only',
          'Inside class constructors',
        ],
        expected_answer: 'At the top level of a React function component or custom hook',
        explanation: 'React relies on call order across renders to preserve hook state reliably.',
      },
      {
        id: 'rq-2',
        type: 'long_theory',
        topic: 'State Lifting',
        prompt: 'Describe when you should lift state up to a common parent component versus keeping state local or moving it into Context.',
        marks: 20,
        expected_answer:
          'Keep state local when only one component needs it; lift state up when sibling components must stay synchronized; use Context or a store when deeply nested branches share global state like auth or theme.',
        explanation: 'Minimal state scope reduces unnecessary re-renders and simplifies debugging.',
      },
      {
        id: 'rq-3',
        type: 'practical_programming',
        topic: 'Custom Hooks',
        prompt: 'Implement a reusable `useToggle(initial = false)` custom hook in TypeScript returning `[value, toggle]`.',
        language: 'typescript',
        starter_code: `import { useState, useCallback } from 'react';\n\nexport function useToggle(initial = false) {\n  // Implement hook\n}\n`,
        marks: 20,
        expected_answer: `import { useState, useCallback } from 'react';\n\nexport function useToggle(initial = false): [boolean, () => void] {\n  const [value, setValue] = useState(initial);\n  const toggle = useCallback(() => setValue((v) => !v), []);\n  return [value, toggle];\n}`,
        explanation: 'Using functional state updater `v => !v` ensures `toggle` stays stable with an empty dependency array.',
      },
    ],
  },
  {
    id: 'asg-3',
    title: 'SQL Joins, Window Functions & Query Optimization',
    course_id: 'course-34',
    course_title: 'SQL',
    topic: 'Relational Joins & Aggregations',
    difficulty: 'Beginner',
    total_marks: 50,
    duration_minutes: 20,
    due_date: '2026-12-22',
    status: 'pending',
    allow_retry: true,
    instructions: [
      'Write ANSI-compliant SQL queries.',
      'Pay close attention to NULL handling in LEFT JOINs.',
    ],
    submission_rules: ['Autosaves every 5 seconds.'],
    questions: [
      {
        id: 'sq-1',
        type: 'multiple_choice',
        topic: 'SQL Joins',
        prompt: 'Which JOIN returns all rows from the left table and matched rows from the right table (with NULLs where unmatched)?',
        marks: 15,
        options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'SELF JOIN'],
        expected_answer: 'LEFT JOIN',
        explanation: 'LEFT OUTER JOIN preserves every record from the left table.',
      },
      {
        id: 'sq-2',
        type: 'practical_programming',
        topic: 'Aggregation Queries',
        prompt: 'Write an SQL query to select `course_id` and total enrolled student count (`total_students`) from `enrollments`, showing only courses with more than 10 students.',
        language: 'sql',
        starter_code: `-- Write your SQL query below\nSELECT `,
        marks: 35,
        expected_answer: `SELECT course_id, COUNT(student_id) AS total_students\nFROM enrollments\nGROUP BY course_id\nHAVING COUNT(student_id) > 10;`,
        explanation: 'HAVING filters grouped aggregate rows after GROUP BY, whereas WHERE filters individual rows before grouping.',
      },
    ],
  },
];

export const INITIAL_EXAMS: FinalExam[] = [
  {
    id: 'exam-react',
    course_id: 'course-15',
    course_title: 'React.js',
    title: 'React.js Professional Certification Final Examination',
    eligible: true,
    available: true,
    total_questions: 5,
    duration_minutes: 45,
    total_marks: 100,
    pass_mark: 70,
    status: 'completed',
    score: 88,
    passed: true,
    completed_at: '2026-11-28',
    instructions: [
      'This is a formal proctored certification examination for React.js.',
      'Minimum pass mark is 70%. Successful completion qualifies you for the TECH565 Official Certificate.',
      'Ensure uninterrupted internet connection and quiet workspace.',
    ],
    questions: [
      {
        id: 'exq-1',
        type: 'multiple_choice',
        topic: 'Virtual DOM & Keys',
        prompt: 'Why should array indices generally be avoided as React `key` props in dynamic lists?',
        marks: 20,
        options: [
          'Reordering or deleting items causes React to mismatch component state across indices',
          'React forbids numeric keys in JSX',
          'Array indices prevent CSS Tailwind classes from applying',
          'Keys are only used by React Router',
        ],
        expected_answer: 'Reordering or deleting items causes React to mismatch component state across indices',
        explanation: 'Stable unique IDs allow React reconciliation to track item identity accurately.',
      },
      {
        id: 'exq-2',
        type: 'true_false',
        topic: 'Concurrent Rendering',
        prompt: 'True or False: Calling a state setter inside a React event handler triggers an asynchronous batched re-render.',
        marks: 15,
        options: ['True', 'False'],
        expected_answer: 'True',
        explanation: 'React 18 automatically batches state updates for optimal render performance.',
      },
      {
        id: 'exq-3',
        type: 'code_analysis',
        topic: 'Effect Dependencies',
        prompt: 'Identify the potential bug in this `useEffect` snippet and explain how to fix it cleanly.',
        code_snippet: `useEffect(() => {\n  const id = setInterval(() => setCount(count + 1), 1000);\n  return () => clearInterval(id);\n}, []);`,
        marks: 25,
        expected_answer: 'Stale closure captures initial count=0 forever. Fix by using functional updater `setCount(c => c + 1)`.',
        explanation: 'Functional state updates always receive the latest committed state without adding `count` to the dependency array.',
      },
      {
        id: 'exq-4',
        type: 'practical_programming',
        topic: 'Forms & Validation',
        prompt: 'Write a controlled React component `SearchBox` with TypeScript props `{ onSearch: (q: string) => void }`.',
        language: 'typescript',
        starter_code: `import React, { useState } from 'react';\n\nexport const SearchBox = ({ onSearch }: { onSearch: (q: string) => void }) => {\n  // Implement controlled input\n};\n`,
        marks: 40,
        expected_answer: `import React, { useState } from 'react';\n\nexport const SearchBox = ({ onSearch }: { onSearch: (q: string) => void }) => {\n  const [query, setQuery] = useState('');\n  return (\n    <input\n      value={query}\n      onChange={(e) => {\n        setQuery(e.target.value);\n        onSearch(e.target.value);\n      }}\n    />\n  );\n};`,
        explanation: 'Controlled inputs keep DOM input state synchronized with React component state.',
      },
    ],
  },
  {
    id: 'exam-python',
    course_id: 'course-1',
    course_title: 'Python',
    title: 'Python Core & Problem-Solving Final Examination',
    eligible: true,
    available: true,
    total_questions: 4,
    duration_minutes: 40,
    total_marks: 100,
    pass_mark: 70,
    status: 'available',
    instructions: [
      'Complete all sections: Objective, Theory, Debugging, and Practical Programming.',
      'Minimum score of 70/100 is required to qualify for your Python Certificate of Completion.',
      'Automatic submission occurs when the countdown timer expires.',
    ],
    questions: [
      {
        id: 'pex-1',
        type: 'multiple_choice',
        topic: 'Python Memory & Tuples',
        prompt: 'Which statement accurately describes a Python tuple compared to a list?',
        marks: 20,
        options: [
          'Tuples are immutable sequences and can be dictionary keys if all elements are hashable',
          'Tuples cannot contain strings',
          'Tuples are always unsorted',
          'Tuples support `.append()` in O(1) time',
        ],
        expected_answer: 'Tuples are immutable sequences and can be dictionary keys if all elements are hashable',
        explanation: 'Immutability makes tuples hashable (when containing hashable items) and memory-efficient.',
      },
      {
        id: 'pex-2',
        type: 'theory' as never,
        topic: 'Generators & Memory',
        prompt: 'Explain why Python generators (`yield`) are preferred over building full lists when processing multi-gigabyte log files.',
        marks: 25,
        expected_answer: 'Generators yield one item lazily on demand instead of loading the entire dataset into RAM, keeping memory usage constant O(1).',
        explanation: 'Lazy evaluation enables streaming pipelines over arbitrarily large datasets.',
      },
      {
        id: 'pex-3',
        type: 'debugging',
        topic: 'Dictionary Safety',
        prompt: 'Fix this function so it never raises a KeyError when a user lacks a `"department"` key.',
        language: 'python',
        starter_code: `def get_department(user: dict) -> str:\n    return user["department"].upper()\n`,
        marks: 25,
        expected_answer: `def get_department(user: dict) -> str:\n    return str(user.get("department", "General")).upper()`,
        explanation: 'Using `.get(key, default)` handles missing keys cleanly.',
      },
      {
        id: 'pex-4',
        type: 'practical_programming',
        topic: 'Data Aggregation',
        prompt: 'Write `count_words(text: str) -> dict[str, int]` returning lowercase word frequencies.',
        language: 'python',
        starter_code: `def count_words(text: str) -> dict[str, int]:\n    pass\n`,
        marks: 30,
        expected_answer: `def count_words(text: str) -> dict[str, int]:\n    counts: dict[str, int] = {}\n    for word in text.lower().split():\n        counts[word] = counts.get(word, 0) + 1\n    return counts`,
        explanation: 'Normalizing case with `.lower()` prevents duplicate counts for capitalized words.',
      },
    ],
  },
  {
    id: 'exam-sql',
    course_id: 'course-34',
    course_title: 'SQL',
    title: 'SQL & Relational Analytics Final Examination',
    eligible: false,
    available: false,
    total_questions: 20,
    duration_minutes: 45,
    total_marks: 100,
    pass_mark: 70,
    status: 'locked',
    instructions: [
      'Complete at least 80% of course lessons and pending assignments to unlock this examination.',
    ],
    questions: [],
  },
];

export const INITIAL_CERTIFICATES: CertificateRecord[] = [
  {
    id: 'cert-1',
    certificate_number: 'TECH565-2026-RCT-00419',
    student_name: 'Chiamaka Okafor',
    student_email: 'chiamaka.okafor@tech565.edu',
    course_id: 'course-15',
    course_name: 'React.js',
    training_topics: [
      'JSX & Component Architecture',
      'React Hooks & State Management',
      'TypeScript & Form Validation',
      'Routing & Production Optimization',
    ],
    completion_date: 'November 28, 2026',
    eligible: true,
    course_completed: true,
    exam_passed: true,
    payment_status: 'approved',
    receipt_filename: 'moniepoint_transfer_chiamaka_rct.jpg',
    receipt_uploaded_at: '2026-11-29 10:15',
    email_sent_status: 'sent',
    issuer_signatory: 'Engr. Micheal Eze',
    issuer_role: 'Director of Engineering, TECH565 SPHERE SKILLS',
  },
  {
    id: 'cert-2',
    certificate_number: 'TECH565-2026-PYT-00502',
    student_name: 'Chiamaka Okafor',
    student_email: 'chiamaka.okafor@tech565.edu',
    course_id: 'course-1',
    course_name: 'Python',
    training_topics: [
      'Variables & Control Flow',
      'Functions, Modules & Comprehensions',
      'Object-Oriented Design',
      'File I/O & Automation',
    ],
    completion_date: 'Pending Final Exam',
    eligible: false,
    course_completed: false,
    exam_passed: false,
    payment_status: 'unpaid',
    email_sent_status: 'not_sent',
    issuer_signatory: 'Engr. Micheal Eze',
    issuer_role: 'Director of Engineering, TECH565 SPHERE SKILLS',
  },
  {
    id: 'cert-3',
    certificate_number: 'TECH565-2026-PYD-00388',
    student_name: 'Ibrahim Suleiman',
    student_email: 'ibrahim.suleiman@tech565.edu',
    course_id: 'course-36',
    course_name: 'Python for Data Analysis',
    training_topics: [
      'NumPy Arrays',
      'Pandas DataFrames',
      'Exploratory Data Analysis',
      'Automated Pipelines',
    ],
    completion_date: 'December 04, 2026',
    eligible: true,
    course_completed: true,
    exam_passed: true,
    payment_status: 'pending_verification',
    receipt_filename: 'moniepoint_receipt_ibrahim_dec04.png',
    receipt_uploaded_at: '2026-12-04 14:40',
    email_sent_status: 'not_sent',
    issuer_signatory: 'Engr. Micheal Eze',
    issuer_role: 'Director of Engineering, TECH565 SPHERE SKILLS',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'not-1',
    title: 'React.js Certificate Approved',
    message: 'Your Moniepoint payment receipt was verified. Your official certificate is ready for download.',
    time: '2 hours ago',
    read: false,
    category: 'certificate',
  },
  {
    id: 'not-2',
    title: 'Python Assignment Due Soon',
    message: 'Python Functions, Loops & Debugging Assessment is due on Dec 18, 2026.',
    time: 'Yesterday',
    read: false,
    category: 'assignment',
  },
  {
    id: 'not-3',
    title: 'Instructor Feedback Posted',
    message: 'Engr. Daniel Adeyemi reviewed your React Hooks & TypeScript Quiz (54/60).',
    time: '3 days ago',
    read: true,
    category: 'course',
  },
];

export const INITIAL_MESSAGES: MessageItem[] = [
  {
    id: 'msg-1',
    sender_name: 'Engr. Daniel Adeyemi',
    sender_role: 'Senior Python & Systems Instructor',
    subject: 'Great progress on Module 2 — Next mentorship check-in',
    preview: 'Hi Chiamaka, your dataclass implementation in Lesson 2.1 was very clean...',
    body: 'Hi Chiamaka,\n\nYour dataclass implementation in Lesson 2.1 was very clean. Before taking the Python Final Examination, make sure you complete the Python Functions & Debugging Assignment so we can review any edge cases during our 1-on-1 session.\n\nBest,\nDaniel Adeyemi',
    timestamp: 'Today, 11:20 AM',
    unread: true,
  },
  {
    id: 'msg-2',
    sender_name: 'TECH565 Academic Registry',
    sender_role: 'Certification Office',
    subject: 'Certificate Issued: React.js (TECH565-2026-RCT-00419)',
    preview: 'Congratulations on passing your React.js Final Examination with 88%...',
    body: 'Congratulations on passing your React.js Final Examination with 88%!\n\nYour payment verification is complete, and your verifiable credential is now active in your Certificates portal and public verification registry.',
    timestamp: 'Nov 29, 2026',
    unread: false,
  },
];

export const MOCK_STUDENTS_DIRECTORY: User[] = [
  DEMO_USERS.student,
  {
    id: 'stu-102',
    first_name: 'Ibrahim',
    last_name: 'Suleiman',
    email: 'ibrahim.suleiman@tech565.edu',
    phone_number: '+234 805 555 0177',
    role: 'student',
    learning_preference: 'Hybrid Cohort',
    enrolled_course_ids: ['course-36', 'course-34'],
    joined_at: '2026-08-20',
    status: 'active',
  },
  {
    id: 'stu-103',
    first_name: 'Grace',
    last_name: 'Balogun',
    email: 'grace.balogun@tech565.edu',
    phone_number: '+234 812 555 0134',
    role: 'student',
    learning_preference: 'One-on-One Mentorship',
    enrolled_course_ids: ['course-44', 'course-45'],
    joined_at: '2026-10-05',
    status: 'active',
  },
  {
    id: 'stu-104',
    first_name: 'David',
    last_name: 'Mensah',
    email: 'david.mensah@tech565.edu',
    phone_number: '+234 701 555 0118',
    role: 'student',
    learning_preference: 'Self-Paced',
    enrolled_course_ids: ['course-50', 'course-55'],
    joined_at: '2026-11-01',
    status: 'pending',
  },
];

export const MOCK_INSTRUCTORS_DIRECTORY: User[] = [
  DEMO_USERS.instructor,
  {
    id: 'inst-202',
    first_name: 'Amina',
    last_name: 'Yusuf',
    email: 'amina.yusuf@tech565.com',
    phone_number: '+234 803 555 0121',
    role: 'instructor',
    joined_at: '2025-01-12',
    status: 'active',
  },
  {
    id: 'inst-203',
    first_name: 'Ngozi',
    last_name: 'Eze',
    email: 'ngozi.eze@tech565.com',
    phone_number: '+234 809 555 0188',
    role: 'instructor',
    joined_at: '2025-04-03',
    status: 'active',
  },
  {
    id: 'inst-204',
    first_name: 'Kemi',
    last_name: 'Adebayo',
    email: 'kemi.adebayo@tech565.com',
    phone_number: '+234 818 555 0166',
    role: 'instructor',
    joined_at: '2025-06-18',
    status: 'active',
  },
];

export const INITIAL_SUBMISSIONS: StudentSubmissionRecord[] = [
  {
    id: 'sub-1',
    student_id: 'stu-101',
    student_name: 'Chiamaka Okafor',
    course_title: 'React.js',
    assignment_title: 'React Hooks, State Architecture & TypeScript Quiz',
    submitted_at: '2026-12-05 16:40',
    score: 54,
    total_marks: 60,
    status: 'graded',
    ai_suggested_score: 54,
    ai_feedback: 'Clean custom hook implementation; minor review needed on useEffect cleanup.',
  },
  {
    id: 'sub-2',
    student_id: 'stu-102',
    student_name: 'Ibrahim Suleiman',
    course_title: 'Python for Data Analysis',
    assignment_title: 'Pandas Grouping & Missing Data Cleaning Lab',
    submitted_at: '2026-12-06 09:15',
    score: null,
    total_marks: 100,
    status: 'pending_review',
    ai_suggested_score: 86,
    ai_feedback: 'Accurate vectorization and groupby aggregations. Suggest adding explicit NaN imputation check.',
  },
  {
    id: 'sub-3',
    student_id: 'stu-103',
    student_name: 'Grace Balogun',
    course_title: 'UI/UX Design',
    assignment_title: 'Design System Tokens & Accessibility Audit',
    submitted_at: '2026-12-06 18:05',
    score: null,
    total_marks: 80,
    status: 'pending_review',
    ai_suggested_score: 74,
    ai_feedback: 'Strong contrast compliance across primary surfaces; expand keyboard focus state notes.',
  },
];
