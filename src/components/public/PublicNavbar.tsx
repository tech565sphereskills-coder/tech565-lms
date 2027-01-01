import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from 'framer-motion';
import {
  ArrowRight,
  Command,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { COURSES } from '@/data/courses';
import { Course } from '@/types';

const NAV_LINKS = [
  { label: 'Home', type: 'anchor' as const, id: 'home', to: '/' },
  { label: 'About Us', type: 'anchor' as const, id: 'about', to: '/#about' },
  { label: 'Courses', type: 'route' as const, id: 'courses', to: '/courses' },
  { label: 'Contact', type: 'route' as const, id: 'contact', to: '/contact' },
];

export const PublicNavbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<string>('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const location = useLocation();
  const navigate = useNavigate();
  const { scrollY, scrollYProgress } = useScroll();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 48);
  });

  // Track active section on scroll
  useEffect(() => {
    if (location.pathname !== '/') return;
    const handleScrollSpy = () => {
      const ids = ['home', 'about', 'courses'];
      const offset = 140;
      for (let i = ids.length - 1; i >= 0; i--) {
        const el = document.getElementById(ids[i]);
        if (el && el.getBoundingClientRect().top <= offset) {
          setActiveId(ids[i]);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollSpy);
  }, [location.pathname]);

  // Ctrl+K / Cmd+K shortcut for Quick Course Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COURSES.slice(0, 6);
    return COURSES.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.short_description.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [query]);

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  };

  const handleQuickSelectCourse = (course: Course) => {
    setSearchOpen(false);
    setQuery('');
    navigate(`/courses/${course.slug}`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full px-2 pt-0 transition-all sm:px-6">
        <motion.div
          layout
          animate={{
            maxWidth: scrolled ? '1080px' : '1280px',
            marginTop: scrolled ? '10px' : '0px',
            borderRadius: scrolled ? '16px' : '0px',
            paddingLeft: scrolled ? '14px' : '16px',
            paddingRight: scrolled ? '14px' : '16px',
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          className={`relative mx-auto border transition-colors duration-300 ${
            scrolled
              ? 'border-brand-border/90 bg-white/88 shadow-cardHover backdrop-blur-xl'
              : 'border-x-0 border-t-0 border-b border-brand-border bg-white/95 backdrop-blur-md'
          }`}
        >
          <div
            className={`flex items-center justify-between transition-all duration-300 ${
              scrolled ? 'h-14' : 'h-18 py-2.5'
            }`}
          >
            {/* Left: Brand Logo */}
            <div className="flex items-center gap-3">
              <BrandLogo to="/" size={scrolled ? 'sm' : 'md'} />
            </div>

            {/* Center: Animated Sliding-Pill Navigation */}
            <nav
              onMouseLeave={() => {
                setHoveredIdx(null);
              }}
              className="relative hidden items-center gap-1 lg:flex"
            >
              {NAV_LINKS.map((item, idx) => {
                const isActive =
                  item.type === 'route'
                    ? item.to === '/courses'
                      ? location.pathname.startsWith('/courses')
                      : location.pathname === item.to
                    : location.pathname === '/' && activeId === item.id;
                const isHighlighted =
                  hoveredIdx === idx || (hoveredIdx === null && isActive);

                return (
                  <div
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  >
                    <Link
                      to={item.to}
                      onClick={(e) => {
                        if (item.type === 'anchor') {
                          e.preventDefault();
                          scrollToSection(item.id);
                        }
                      }}
                      className={`relative z-10 inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                        isHighlighted
                          ? 'text-brand-primary'
                          : 'text-brand-ink hover:text-brand-primary'
                      }`}
                    >
                      {isHighlighted && (
                        <motion.span
                          layoutId="tech565-nav-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 -z-10 rounded-full bg-brand-tint"
                        />
                      )}
                      <span>{item.label}</span>
                    </Link>
                  </div>
                );
              })}
            </nav>

            {/* Right: Search Command + Verify + Login + Get Started */}
            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-light/70 px-3 py-1.5 text-xs font-medium text-brand-muted transition hover:border-brand-primary hover:bg-white hover:text-brand-primary"
                title="Quick Course Search (Ctrl+K)"
              >
                <Search className="h-3.5 w-3.5" />
                {!scrolled && <span>Search</span>}
                <kbd className="hidden items-center gap-0.5 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-muted shadow-sm xl:inline-flex">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              </button>

              {!scrolled && (
                <Link
                  to="/verify-certificate"
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-brand-secondary transition hover:bg-brand-light hover:text-brand-primary"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Verify</span>
                </Link>
              )}

              <Link
                to="/login"
                className="rounded-full px-3.5 py-2 text-xs font-semibold text-brand-ink transition hover:bg-brand-light hover:text-brand-primary xl:text-sm"
              >
                Student Login
              </Link>

              <Link
                to="/register"
                className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-full bg-brand-primary px-5 py-2 text-xs font-semibold text-white shadow-soft transition hover:bg-brand-primaryHover xl:text-sm"
              >
                <span>Get Started</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            {/* Mobile Controls */}
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search courses"
                className="rounded-xl border border-brand-border p-2 text-brand-ink hover:bg-brand-light"
              >
                <Search className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                className="rounded-xl border border-brand-border p-2 text-brand-ink hover:bg-brand-light"
                aria-label="Toggle menu"
              >
                {mobileOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Scroll Progress Hairline Bar */}
          <motion.div
            style={{ scaleX: scrollYProgress, transformOrigin: '0%' }}
            className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-accent"
          />

          {/* Mobile Drawer */}
          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden border-t border-brand-border lg:hidden"
              >
                <div className="flex flex-col space-y-1 py-4">
                  {NAV_LINKS.map((item) =>
                    item.type === 'route' ? (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl px-3 py-2.5 text-sm font-medium text-brand-ink hover:bg-brand-light hover:text-brand-primary"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        key={item.label}
                        href={item.to}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(item.id);
                        }}
                        className="rounded-xl px-3 py-2.5 text-sm font-medium text-brand-ink hover:bg-brand-light hover:text-brand-primary"
                      >
                        {item.label}
                      </a>
                    )
                  )}
                  <Link
                    to="/verify-certificate"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-medium text-brand-secondary hover:bg-brand-light"
                  >
                    Verify Certificate
                  </Link>
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl border border-brand-border py-2.5 text-center text-sm font-semibold text-brand-ink"
                    >
                      Student Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-brand-primary py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Get Started
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </header>

      {/* Quick Course Command Search Modal (Ctrl+K) */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 z-50 flex items-start justify-center bg-brand-dark/50 p-4 pt-20 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl overflow-hidden rounded-2xl border border-brand-border bg-white shadow-cardHover"
            >
              <div className="flex items-center gap-3 border-b border-brand-border px-4 py-3.5">
                <Search className="h-4 w-4 text-brand-primary" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 55+ courses (Python, React, SQL, Figma, AI...)"
                  className="flex-1 text-sm text-brand-dark placeholder:text-brand-muted focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="rounded-lg bg-brand-light px-2 py-1 text-[11px] font-semibold text-brand-muted hover:text-brand-dark"
                >
                  ESC
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {searchResults.length === 0 ? (
                  <p className="py-8 text-center text-sm text-brand-muted">
                    No matching courses for &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  searchResults.map((course) => (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => handleQuickSelectCourse(course)}
                      className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:bg-brand-light"
                    >
                      <div>
                        <p className="text-sm font-bold text-brand-dark">
                          {course.title}
                        </p>
                        <p className="text-xs text-brand-muted">
                          {course.category} &bull; {course.level}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-brand-primary">
                        View →
                      </span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
