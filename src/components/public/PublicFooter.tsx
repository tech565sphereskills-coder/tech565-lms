import React from 'react';
import { Link } from 'react-router-dom';
import { Globe, Linkedin, Mail, MapPin, Phone, Twitter, Youtube } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { usePlatform } from '@/context/PlatformContext';

export const PublicFooter: React.FC = () => {
  const { cmsSettings } = usePlatform();
  return (
    <footer className="border-t border-brand-border bg-brand-dark text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <BrandLogo to="/" size="sm" onDark />
            <p className="text-sm leading-relaxed text-slate-300/90">
              TECH565 SPHERE SKILLS is a modern technology education and
              assessment company empowering learners with real-world digital,
              programming, data, and design expertise.
            </p>
            <div className="flex items-center gap-3 pt-1">
              {[
                { icon: Twitter, label: 'Twitter', href: '#twitter' },
                { icon: Linkedin, label: 'LinkedIn', href: '#linkedin' },
                { icon: Youtube, label: 'YouTube', href: '#youtube' },
                { icon: Globe, label: 'Website', href: '/' },
              ].map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-brand-accent hover:text-brand-accent"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="/#home" className="transition hover:text-brand-accent">
                  Home
                </a>
              </li>
              <li>
                <a href="/#about" className="transition hover:text-brand-accent">
                  About TECH565
                </a>
              </li>
              <li>
                <Link to="/courses" className="transition hover:text-brand-accent">
                  Explore All Courses
                </Link>
              </li>
              <li>
                <a href="/#testimonials" className="transition hover:text-brand-accent">
                  Student Testimonials
                </a>
              </li>
              <li>
                <Link
                  to="/verify-certificate"
                  className="transition hover:text-brand-accent"
                >
                  Verify a Certificate
                </Link>
              </li>
              <li>
                <Link
                  to="/attendance-policy"
                  className="transition hover:text-brand-accent"
                >
                  Attendance Policy
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-brand-accent">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Course Categories & Student Portal */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Categories & Portals
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/courses?category=Programming%20Languages"
                  className="transition hover:text-brand-accent"
                >
                  Programming & Web Dev
                </Link>
              </li>
              <li>
                <Link
                  to="/courses?category=Data%20Analytics"
                  className="transition hover:text-brand-accent"
                >
                  Mobile, Data & Databases
                </Link>
              </li>
              <li>
                <Link
                  to="/courses?category=Other%20Technology%20Skills"
                  className="transition hover:text-brand-accent"
                >
                  UI/UX, AI & Cybersecurity
                </Link>
              </li>
              <li>
                <Link to="/student" className="transition hover:text-brand-accent">
                  Student Portal
                </Link>
              </li>
              <li>
                <Link to="/instructor" className="transition hover:text-brand-accent">
                  Instructor Portal
                </Link>
              </li>
              <li>
                <Link to="/admin" className="transition hover:text-brand-accent">
                  Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Contact TECH565
            </h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
                <a
                  href={`mailto:${cmsSettings.contactEmail}`}
                  className="transition hover:text-brand-accent"
                >
                  {cmsSettings.contactEmail}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
                <a
                  href={`tel:${cmsSettings.contactPhone}`}
                  className="transition hover:text-brand-accent"
                >
                  {cmsSettings.contactPhone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
                <span>Abule Egba, Lagos, Nigeria</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-7 text-xs text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} TECH565 SPHERE SKILLS. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/login" className="hover:text-white">
              Student Login
            </Link>
            <Link to="/verify-certificate" className="hover:text-white">
              Certificate Registry
            </Link>
            <Link to="/attendance-policy" className="hover:text-white">
              Attendance Policy
            </Link>
            <Link to="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link to="/refund-policy" className="hover:text-white">
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
