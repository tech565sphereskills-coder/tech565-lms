import React from 'react';
import { Outlet } from 'react-router-dom';
import { PublicNavbar } from '@/components/public/PublicNavbar';
import { PublicFooter } from '@/components/public/PublicFooter';

export const PublicLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col bg-white text-brand-ink">
      <PublicNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
};
