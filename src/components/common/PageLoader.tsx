import React from 'react';
import { BrandLogo } from './BrandLogo';

export const PageLoader: React.FC = () => {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-8">
      <BrandLogo to="" size="sm" className="animate-pulse" />
      <div className="mt-4 h-1.5 w-40 overflow-hidden rounded-full bg-brand-tint">
        <div className="h-full w-1/2 animate-[marquee-scroll_1.2s_linear_infinite] rounded-full bg-brand-primary" />
      </div>
      <p className="mt-3 text-xs font-medium text-brand-muted">
        Loading TECH565 workspace...
      </p>
    </div>
  );
};
