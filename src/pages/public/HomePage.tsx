import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Quote,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import { COURSES } from '@/data/courses';
import { usePlatform } from '@/context/PlatformContext';

const HERO_LANGUAGES = [
  'Python',
  'Java',
  'JavaScript',
  'TypeScript',
  'C',
  'C++',
  'C#',
  'Go',
  'Swift',
  'Kotlin',
  'R',
];

const FEATURED_SIX_SLUGS = [
  'python',
  'react-js',
  'sql',
  'flutter',
  'ui-ux-design',
  'artificial-intelligence',
];

const TESTIMONIALS = [
  {
    name: 'Oluwaseun Adewale',
    initials: 'OA',
    role: 'Backend Engineering Graduate',
    course: 'Python & Django Engineering',
    rating: 5,
    quote:
      'TECH565 transformed how I architect backend systems. The 1-on-1 mentorship and live coding assessments gave me the discipline and confidence to build production REST APIs from scratch.',
  },
  {
    name: 'Zainab Mohammed',
    initials: 'ZM',
    role: 'Data Analyst Track',
    course: 'Data Analytics (SQL & Power BI)',
    rating: 5,
    quote:
      'Every module ended with a practical dataset project and direct instructor feedback. Passing my final examination and earning a verifiable certificate opened real career opportunities.',
  },
  {
    name: 'Samuel Osei',
    initials: 'SO',
    role: 'Frontend Software Developer',
    course: 'React.js & TypeScript',
    rating: 5,
    quote:
      'The curriculum is clean, structured, and genuinely practical. No fluff—just modern software engineering standards, real TypeScript challenges, and responsive mentorship.',
  },
  {
    name: 'Amaka Nwankwo',
    initials: 'AN',
    role: 'Product Design Graduate',
    course: 'UI/UX Design & Figma',
    rating: 5,
    quote:
      'From wireframes to reusable design systems, TECH565 gave me structured portfolio projects and honest critique at every single milestone.',
  },
];

export const HomePage: React.FC = () => {
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const { cmsSettings, courses } = usePlatform();

  const featuredCourses = FEATURED_SIX_SLUGS.map((slug) =>
    courses.find((c) => c.slug === slug)
  ).filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div id="home">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-light/75 via-white to-white pb-16 pt-12 sm:pb-24 sm:pt-16">
        <div className="pointer-events-none absolute -right-32 -top-24 h-96 w-96 rounded-full bg-brand-accent/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-secondary">
              {cmsSettings.organizationName}
            </p>

            <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.13] tracking-tight text-brand-dark sm:text-5xl">
              {cmsSettings.heroTitle}{' '}
              <span className="text-brand-primary">
                {cmsSettings.heroHighlight}
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-muted">
              {cmsSettings.heroSubtitle}
            </p>

            <div className="mt-6 border-l-2 border-brand-primary pl-4">
              <p className="font-display text-sm font-bold text-brand-dark sm:text-base">
                {cmsSettings.leadProfile}
              </p>
              <p className="mt-0.5 text-xs text-brand-muted sm:text-sm">
                Mentoring learners with 15 years of hands-on engineering across
                all core programming languages:
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {HERO_LANGUAGES.map((lang) => (
                <span
                  key={lang}
                  className="rounded-lg border border-brand-border bg-brand-light px-3 py-1 text-xs font-semibold text-brand-dark"
                >
                  {lang}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-7 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-primaryHover"
              >
                Explore Courses
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-brand-border bg-white px-7 py-3.5 text-sm font-semibold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
              >
                Start Learning
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="lg:col-span-5"
          >
            <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-brand-border bg-gradient-to-b from-[#EDF7FD] via-[#D8EFFB] to-[#C2E5F9] shadow-cardHover">
              <div className="px-6 pt-8">
                <img
                  src="/images/oludare-micheal.png"
                  alt="Oludare Micheal — Full-Stack Developer with 15 years experience"
                  className="mx-auto h-[350px] w-auto object-contain object-bottom sm:h-[400px]"
                />
              </div>
              <div className="bg-brand-dark px-6 py-4 text-white">
                <p className="font-display text-base font-bold tracking-tight">
                  Oludare Micheal
                </p>
                <p className="mt-0.5 text-xs text-sky-200">
                  Full-Stack Developer &bull; 15 Years Experience
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. ABOUT TECH565 */}
      <section
        id="about"
        className="border-t border-brand-border bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-secondary">
              About TECH565 SPHERE SKILLS
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
              Practical Technology Training Built for Real-World Mastery
            </h2>
            <p className="mt-4 text-base leading-relaxed text-brand-muted">
              TECH565 SPHERE SKILLS provides technology training, practical
              programming lessons, one-on-one mentorship, and career-focused
              assessments to help learners thrive in software engineering, data,
              and design.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-brand-border bg-brand-light/60 p-7 shadow-card">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-primary text-white">
                <Target className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-brand-dark">
                Our Mission
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-brand-muted">
                To equip aspiring and advancing technologists with practical
                software engineering, data, database, and design skills through
                structured instruction and measurable assessments.
              </p>
            </div>

            <div className="rounded-2xl border border-brand-border bg-white p-7 shadow-card">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-secondary text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-brand-dark">
                Our Vision
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-brand-muted">
                To become a trusted technology learning and credentialing
                institution—bridging classroom theory and global engineering
                standards.
              </p>
            </div>

            <div className="rounded-2xl border border-brand-border bg-brand-light/60 p-7 shadow-card">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-dark text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-brand-dark">
                Why TECH565 Exists
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-brand-muted">
                We replace passive video watching with hands-on coding exercises,
                personal mentor feedback, and verified final examinations so
                every graduate builds true confidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SHORT COURSES (6-CARD GRID) */}
      <section
        id="courses"
        className="border-t border-brand-border bg-brand-light/50 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-brand-secondary">
                Popular Tracks
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
                Featured Technology Courses
              </h2>
              <p className="mt-2 text-sm text-brand-muted sm:text-base">
                Click any course below to view its tuition price, modules, and
                full curriculum.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-primaryHover"
            >
              View All {COURSES.length} Courses
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((course) => (
              <Link
                key={course.id}
                to={`/courses/${course.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-white shadow-card transition duration-200 hover:-translate-y-1 hover:border-brand-secondary hover:shadow-cardHover"
              >
                <div className="relative h-44 overflow-hidden bg-brand-tint">
                  <img
                    src={course.image_url}
                    alt={course.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/55 via-transparent to-transparent" />
                  <span className="absolute left-3.5 top-3.5 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-brand-primary shadow-sm">
                    {course.category}
                  </span>
                  <span className="absolute bottom-3 right-3.5 rounded-lg bg-brand-dark/85 px-2.5 py-1 text-[11px] font-semibold text-white">
                    {course.level}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-brand-dark group-hover:text-brand-primary">
                      {course.title}
                    </h3>
                    <span className="shrink-0 rounded-lg bg-brand-tint px-2.5 py-1 text-xs font-extrabold text-brand-primary">
                      {course.price}
                    </span>
                  </div>

                  <p className="mt-2 flex-1 text-sm leading-relaxed text-brand-muted">
                    {course.short_description}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-brand-border pt-3 text-xs text-brand-muted">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-brand-secondary" />
                      {course.duration}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-brand-secondary" />
                      {course.total_lessons} Lessons
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. CLASSIC IMAGE-FREE EDITORIAL TESTIMONIALS */}
      <section
        id="testimonials"
        className="border-t border-brand-border bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-secondary">
                Learner Stories
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
                Trusted by Aspiring Engineers &amp; Technologists
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-1.5 sm:flex">
                {TESTIMONIALS.map((item, idx) => (
                  <button
                    key={item.name}
                    type="button"
                    aria-label={`View testimonial ${idx + 1}`}
                    onClick={() => setTestimonialIdx(idx)}
                    className={`h-2 rounded-full transition-all ${
                      testimonialIdx === idx
                        ? 'w-7 bg-brand-primary'
                        : 'w-2 bg-brand-border hover:bg-brand-secondary'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setTestimonialIdx((i) =>
                      i === 0 ? TESTIMONIALS.length - 1 : i - 1
                    )
                  }
                  aria-label="Previous testimonial"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-border bg-white text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length)
                  }
                  aria-label="Next testimonial"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-border bg-white text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Featured Editorial Spotlight Quote (Zero Images) */}
          {(() => {
            const featured = TESTIMONIALS[testimonialIdx];
            const supporting = TESTIMONIALS.map((item, idx) => ({
              ...item,
              originalIdx: idx,
            })).filter((_, idx) => idx !== testimonialIdx);

            return (
              <div className="mt-10 space-y-6">
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-[#0B2240] to-brand-primary p-7 text-white shadow-cardHover sm:p-10">
                  <Quote className="pointer-events-none absolute right-8 top-6 h-20 w-20 text-brand-accent/15" />

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: featured.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-4 w-4 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-brand-accent">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified TECH565 Learner
                    </span>
                  </div>

                  <blockquote className="relative z-10 mt-6 max-w-4xl font-display text-lg font-medium leading-relaxed text-white sm:text-2xl">
                    &ldquo;{featured.quote}&rdquo;
                  </blockquote>

                  <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-accent/40 bg-white/10 font-display text-sm font-extrabold tracking-wider text-brand-accent">
                        {featured.initials}
                      </div>
                      <div>
                        <p className="font-display text-base font-bold text-white">
                          {featured.name}
                        </p>
                        <p className="text-xs text-sky-200">
                          {featured.role} &bull;{' '}
                          <span className="font-semibold text-white">
                            {featured.course}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3-Column Supporting Quote Grid (Zero Images, Interactive) */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {supporting.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setTestimonialIdx(item.originalIdx)}
                      className="group flex flex-col justify-between rounded-2xl border border-brand-border bg-brand-light/45 p-6 text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand-primary hover:bg-white hover:shadow-cardHover"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="flex gap-1">
                            {Array.from({ length: item.rating }).map((_, s) => (
                              <Star
                                key={s}
                                className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                              />
                            ))}
                          </div>
                          <Quote className="h-5 w-5 text-brand-secondary/35 transition group-hover:text-brand-primary/60" />
                        </div>

                        <p className="mt-4 text-sm leading-relaxed text-brand-muted">
                          &ldquo;{item.quote}&rdquo;
                        </p>
                      </div>

                      <div className="mt-6 flex items-center gap-3 border-t border-brand-border pt-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint font-display text-xs font-extrabold text-brand-primary">
                          {item.initials}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-brand-dark">
                            {item.name}
                          </p>
                          <p className="text-xs font-medium text-brand-secondary">
                            {item.course}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* Floating WhatsApp Swift Enquiry Button */}
      <a
        href="https://wa.me/2348103273004?text=Hello%20TECH565%20SPHERE%20SKILLS%2C%20I%20would%20like%20to%20make%20a%20swift%20enquiry."
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Swift Enquiry +2348103273004"
        className="group fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#25D366] p-3.5 text-white shadow-cardHover transition duration-200 hover:-translate-y-0.5 hover:bg-[#1EB958] sm:px-4 sm:py-3 print:hidden"
      >
        <svg
          className="h-6 w-6 shrink-0 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.07c-.24.69-1.41 1.32-1.95 1.4-.5.08-1.14.11-1.84-.11-.42-.13-.97-.31-1.67-.61-2.94-1.27-4.86-4.24-5.01-4.44-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.59.83 2.04.9 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.3.15.47.12.64-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.7-.17 1.39z" />
        </svg>
        <span className="hidden text-xs font-bold tracking-wide sm:inline">
          Swift Enquiry
        </span>
      </a>
    </div>
  );
};
