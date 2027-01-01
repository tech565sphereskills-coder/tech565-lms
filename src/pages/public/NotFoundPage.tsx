import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-brand-light/40 px-4 py-20">
      <div className="max-w-md rounded-2xl border border-brand-border bg-white p-8 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-tint text-brand-primary">
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-brand-secondary">
          404 • Page Not Found
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-brand-dark">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          The route you requested does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-primaryHover"
          >
            <ArrowLeft className="h-4 w-4" />
            Return Home
          </Link>
          <Link
            to="/courses"
            className="rounded-xl border border-brand-border px-5 py-2.5 text-sm font-semibold text-brand-ink hover:border-brand-primary"
          >
            Browse Courses
          </Link>
        </div>
      </div>
    </div>
  );
};
