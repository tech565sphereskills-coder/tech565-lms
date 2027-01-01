import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types';
import { usePlatform } from '@/context/PlatformContext';
import { DEMO_MODE } from '@/services/api';

export interface SidebarNavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

interface PortalShellProps {
  portalName: string;
  role: UserRole;
  navItems: SidebarNavItem[];
  notificationsPath?: string;
}

export const PortalShell: React.FC<PortalShellProps> = ({
  portalName,
  role,
  navItems,
  notificationsPath,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { user, loginAsRole, logout } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    usePlatform();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handlePortalSwitch = (targetRole: UserRole) => {
    loginAsRole(targetRole);
    setSwitcherOpen(false);
    if (targetRole === 'student') navigate('/student');
    if (targetRole === 'instructor') navigate('/instructor');
    if (targetRole === 'admin') navigate('/admin');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-brand-light/60 text-brand-ink">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-brand-dark/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-brand-border bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '272px' }}
      >
        <div className="flex h-16 items-center justify-between border-b border-brand-border px-5">
          <BrandLogo to="/" size="sm" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-brand-muted hover:bg-brand-light lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-brand-border bg-brand-light/70 px-5 py-3">
          <span className="inline-flex items-center rounded-full bg-brand-tint px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-primary">
            {portalName}
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={
                  item.to === '/student' ||
                  item.to === '/instructor' ||
                  item.to === '/admin'
                }
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-primary text-white shadow-sm'
                      : 'text-brand-muted hover:bg-brand-light hover:text-brand-primary'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span className="rounded-full bg-brand-accent/20 px-2 py-0.5 text-[11px] font-bold text-brand-primary">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-brand-border p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-brand-border bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-brand-border p-2 text-brand-ink hover:bg-brand-light lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium text-brand-muted">
                TECH565 SPHERE SKILLS
              </p>
              <h2 className="text-sm font-bold text-brand-dark sm:text-base">
                {portalName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Portal Switcher available in Demo Mode */}
            {DEMO_MODE && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-brand-light px-3 py-1.5 text-xs font-semibold text-brand-primary transition hover:border-brand-secondary"
                >
                  <span className="hidden sm:inline">Switch View:</span>
                  <span className="capitalize">{role}</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {switcherOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-brand-border bg-white p-1.5 shadow-cardHover">
                    <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                      Platform Interfaces
                    </p>
                    <button
                      type="button"
                      onClick={() => handlePortalSwitch('student')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-brand-ink hover:bg-brand-light"
                    >
                      <span>Student Dashboard</span>
                      {role === 'student' && (
                        <span className="h-2 w-2 rounded-full bg-brand-secondary" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePortalSwitch('instructor')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-brand-ink hover:bg-brand-light"
                    >
                      <span>Instructor Dashboard</span>
                      {role === 'instructor' && (
                        <span className="h-2 w-2 rounded-full bg-brand-secondary" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePortalSwitch('admin')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-brand-ink hover:bg-brand-light"
                    >
                      <span>Admin Dashboard</span>
                      {role === 'admin' && (
                        <span className="h-2 w-2 rounded-full bg-brand-secondary" />
                      )}
                    </button>
                    <div className="my-1 border-t border-brand-border" />
                    <Link
                      to="/"
                      onClick={() => setSwitcherOpen(false)}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-brand-primary hover:bg-brand-light"
                    >
                      <span>Public Website</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setSwitcherOpen(false);
                }}
                className="relative rounded-xl border border-brand-border p-2 text-brand-muted transition hover:bg-brand-light hover:text-brand-primary"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-secondary text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-brand-border bg-white p-3 shadow-cardHover">
                  <div className="flex items-center justify-between border-b border-brand-border pb-2">
                    <span className="text-xs font-bold text-brand-dark">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-semibold text-brand-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                    {notifications.slice(0, 5).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className={`w-full rounded-xl p-2.5 text-left text-xs transition ${
                          n.read
                            ? 'bg-white text-brand-muted hover:bg-brand-light/40'
                            : 'bg-brand-light text-brand-dark hover:bg-brand-tint/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-brand-dark">
                            {n.title}
                          </span>
                          <span className="text-[10px] text-brand-muted">
                            {n.time}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-brand-muted">
                          {n.message}
                        </p>
                      </button>
                    ))}
                  </div>
                  {notificationsPath && (
                    <Link
                      to={notificationsPath}
                      onClick={() => setNotifOpen(false)}
                      className="mt-2 block rounded-xl bg-brand-light py-2 text-center text-xs font-bold text-brand-primary hover:bg-brand-tint"
                    >
                      View All Notifications
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-brand-border bg-white px-2.5 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">
                {user?.first_name?.[0] ?? 'T'}
                {user?.last_name?.[0] ?? 'S'}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold leading-tight text-brand-dark">
                  {user ? `${user.first_name} ${user.last_name}` : 'TECH565 User'}
                </p>
                <p className="text-[11px] capitalize text-brand-muted">{role}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
