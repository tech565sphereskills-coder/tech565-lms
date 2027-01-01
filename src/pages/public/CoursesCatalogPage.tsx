import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  Tag,
} from 'lucide-react';
import { COURSE_CATEGORIES, COURSES } from '@/data/courses';
import { CourseCategory, CourseLevel } from '@/types';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'title-asc';

function parseNairaPrice(price: string): number {
  const digits = Number(price.replace(/[^0-9]/g, ''));
  return Number.isFinite(digits) ? digits : 0;
}

export const CoursesCatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory =
    (searchParams.get('category') as CourseCategory | null) || 'All';

  const [selectedCategory, setSelectedCategory] = useState<'All' | CourseCategory>(
    COURSE_CATEGORIES.includes(initialCategory as CourseCategory)
      ? (initialCategory as CourseCategory)
      : 'All'
  );
  const [selectedLevel, setSelectedLevel] = useState<'All' | CourseLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [page, setPage] = useState(1);
  const perPage = 12;

  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat && COURSE_CATEGORIES.includes(cat as CourseCategory)) {
      setSelectedCategory(cat as CourseCategory);
    } else if (!cat) {
      setSelectedCategory('All');
    }
    setPage(1);
  }, [searchParams]);

  const handleCategoryChange = (cat: 'All' | CourseCategory) => {
    setSelectedCategory(cat);
    setPage(1);
    if (cat === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ category: cat });
    }
  };

  const filtered = COURSES.filter((course) => {
    const matchCat =
      selectedCategory === 'All' || course.category === selectedCategory;
    const matchLvl =
      selectedLevel === 'All' || course.level === selectedLevel;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      course.title.toLowerCase().includes(q) ||
      course.category.toLowerCase().includes(q) ||
      course.short_description.toLowerCase().includes(q);
    return matchCat && matchLvl && matchQuery;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'price-asc') return parseNairaPrice(a.price) - parseNairaPrice(b.price);
    if (sortBy === 'price-desc') return parseNairaPrice(b.price) - parseNairaPrice(a.price);
    if (sortBy === 'title-asc') return a.title.localeCompare(b.title);
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedCourses = sorted.slice(
    (safePage - 1) * perPage,
    safePage * perPage
  );

  return (
    <div className="bg-brand-light/40 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-brand-border pb-8 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-brand-secondary">
              TECH565 Course Catalog ({COURSES.length} Programs)
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
              Explore All Technology Courses
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-brand-muted sm:text-base">
              Click any course to view its full curriculum, training topics,
              tuition fee, and enrollment options.
            </p>
          </div>

          {/* Search, Level & Sort Filter */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Python, React, SQL..."
                className="w-full rounded-xl border border-brand-border bg-white py-2.5 pl-10 pr-4 text-sm text-brand-ink focus:border-brand-primary focus:outline-none"
              />
            </div>

            <select
              value={selectedLevel}
              onChange={(e) => {
                setSelectedLevel(e.target.value as 'All' | CourseLevel);
                setPage(1);
              }}
              className="rounded-xl border border-brand-border bg-white px-4 py-2.5 text-sm font-medium text-brand-ink focus:border-brand-primary focus:outline-none"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              aria-label="Sort courses"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="rounded-xl border border-brand-border bg-white px-4 py-2.5 text-sm font-medium text-brand-ink focus:border-brand-primary focus:outline-none"
            >
              <option value="featured">Featured Order</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="title-asc">Title: A–Z</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChange('All')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              selectedCategory === 'All'
                ? 'bg-brand-primary text-white shadow-sm'
                : 'border border-brand-border bg-white text-brand-ink hover:border-brand-primary hover:text-brand-primary'
            }`}
          >
            All Categories ({COURSES.length})
          </button>
          {COURSE_CATEGORIES.map((cat) => {
            const count = COURSES.filter((c) => c.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  selectedCategory === cat
                    ? 'bg-brand-primary text-white shadow-sm'
                    : 'border border-brand-border bg-white text-brand-ink hover:border-brand-primary hover:text-brand-primary'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Course Grid */}
        {sorted.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center">
            <p className="font-display text-lg font-bold text-brand-dark">
              No courses matched your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedLevel('All');
                setSortBy('featured');
                handleCategoryChange('All');
              }}
              className="mt-4 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white"
            >
              Show All Courses
            </button>
          </div>
        ) : (
          <>
            <div className="mt-6 flex items-center justify-between text-xs text-brand-muted">
              <span>
                Showing {(safePage - 1) * perPage + 1}–
                {Math.min(safePage * perPage, sorted.length)} of {sorted.length}{' '}
                courses
              </span>
              <span>
                Page {safePage} of {totalPages}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedCourses.map((course) => (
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
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg font-bold text-brand-dark group-hover:text-brand-primary">
                      {course.title}
                    </h2>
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

                  <div className="mt-4 flex items-center justify-between text-xs font-bold text-brand-primary">
                    <span className="inline-flex items-center gap-1">
                      <Tag className="h-3.5 w-3.5" />
                      View Curriculum & Price
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-semibold text-brand-dark hover:border-brand-primary disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <span className="px-3 text-xs font-bold text-brand-primary">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-semibold text-brand-dark hover:border-brand-primary disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
