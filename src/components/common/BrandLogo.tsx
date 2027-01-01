import React from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  size?: 'sm' | 'md' | 'lg';
  onDark?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  to = '/',
  size = 'md',
  onDark = false,
  className = '',
}) => {
  const heightClass =
    size === 'sm' ? 'h-8 sm:h-9' : size === 'lg' ? 'h-11 sm:h-14' : 'h-9 sm:h-11';

  const img = (
    <div
      className={`inline-flex items-center shrink-0 ${
        onDark ? 'rounded-xl bg-white px-3 py-1.5 shadow-sm' : ''
      } ${className}`}
    >
      <img
        src="/images/tech565-logo.jpg"
        alt="TECH565 SPHERE SKILLS"
        className={`${heightClass} w-auto object-contain select-none`}
      />
    </div>
  );

  if (!to) return img;
  return (
    <Link to={to} className="inline-flex items-center focus:outline-none">
      {img}
    </Link>
  );
};
