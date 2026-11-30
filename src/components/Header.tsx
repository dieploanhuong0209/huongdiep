import React from 'react';
import { ProfileData } from '../types/portfolio';

const menus = [
  { label: 'A–Z', href: '/' },
  { label: 'Out', href: '/out' },
  { label: 'In', href: '/in' },
  { label: 'Me', href: '/me' },
] as const;

interface HeaderProps {
  profile: ProfileData;
  activePath: string;
}

export const Header: React.FC<HeaderProps> = ({ profile, activePath }) => (
  <header className={`pt-12 sm:pt-16 pb-8 ${activePath === '/out' ? 'border-b border-stone-200/80' : ''}`}>
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-5">
      <div>
        <h1 className="font-editorial-serif text-4xl sm:text-5xl font-normal text-stone-900 tracking-tight leading-none">
          <a href="/" className="no-underline">{profile.name || 'Hương Diệp'}</a>
        </h1>
        <p className="font-editorial-mono italic text-xs tracking-[0.28em] text-stone-700 uppercase font-medium mt-2">
          {profile.title || 'WRITER'}
        </p>
      </div>
      <nav aria-label="Main navigation" className="ml-auto flex items-center gap-x-5 sm:gap-x-8 font-be-vietnam text-sm">
        {menus.map(({ label, href }) => (
          <a key={href} href={href}
             aria-current={activePath === href ? 'page' : undefined}
             className={`py-1 no-underline transition-colors duration-150 hover:text-[#2447E8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2447E8] ${activePath === href ? 'text-[#2447E8] font-medium' : 'text-stone-900 font-normal'}`}>
            {label}
          </a>
        ))}
      </nav>
    </div>
  </header>
);
