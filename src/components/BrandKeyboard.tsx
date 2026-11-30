import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Article } from '../types/portfolio';

const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

// Older records do not have a separate brand field; use the existing title prefix.
export function getArticleBrand(article: Article): string {
  const explicit = article.brand?.trim();
  if (explicit) return explicit;
  const match = article.title.match(/^(.+?)\s*\|\s*.+$/);
  return match?.[1].trim() || '';
}

export function brandKey(name: string): string {
  return name.normalize('NFC').replace(/[‘’]/g, "'").trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
}

function initial(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'D').trim().charAt(0).toUpperCase();
}

function readLetter(): string {
  const value = new URLSearchParams(window.location.search).get('letter')?.toUpperCase() || '';
  return /^[A-Z]$/.test(value) ? value : '';
}

export const BrandKeyboard: React.FC<{ articles: Article[] }> = ({ articles }) => {
  const [letter, setLetter] = useState(readLetter);
  const groups = useMemo(() => {
    const unique = new Map<string, string>();
    for (const article of articles) {
      const name = getArticleBrand(article);
      const key = brandKey(name);
      if (key && !unique.has(key)) unique.set(key, name);
    }
    const result: Record<string, string[]> = {};
    for (const name of unique.values()) {
      const char = initial(name);
      if (!/^[A-Z]$/.test(char)) continue;
      (result[char] ||= []).push(name);
    }
    for (const names of Object.values(result)) names.sort((a, b) => a.localeCompare(b, 'vi', { sensitivity: 'base' }));
    return result;
  }, [articles]);

  const chooseLetter = (key: string) => {
    setLetter(key);
    const url = new URL(window.location.href);
    url.searchParams.set('letter', key);
    window.history.replaceState(window.history.state, '', url);
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.repeat) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.matches('input, textarea, select') || target.isContentEditable)) return;
      const key = event.key.toUpperCase();
      if (/^[A-Z]$/.test(key) && groups[key]?.length) chooseLetter(key);
    };
    const onPop = () => setLetter(readLetter());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('popstate', onPop); };
  }, [groups]);

  return (
    <main className="pt-16 sm:pt-24 pb-16 min-h-[62vh]">
      <div role="group" aria-label="Browse brands alphabetically" className="mx-auto max-w-[680px] space-y-2 sm:space-y-3">
        {rows.map(row => (
          <div key={row} className="flex justify-center gap-1 sm:gap-2">
            {row.split('').map(key => {
              const available = Boolean(groups[key]?.length);
              return <button key={key} type="button" disabled={!available}
                aria-label={`${key}${available ? '' : ' — no brands'}`} aria-pressed={letter === key}
                onClick={() => chooseLetter(key)}
                className={`flex aspect-square w-[9%] max-w-[60px] items-center justify-center bg-transparent border-0 font-be-vietnam text-xl sm:text-3xl font-normal transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2447E8] ${letter === key && available ? 'text-[#2447E8]' : available ? 'text-stone-900 hover:text-[#2447E8] cursor-pointer' : 'text-stone-300 cursor-default'}`}>
                {key}
              </button>;
            })}
          </div>
        ))}
      </div>
      <div aria-live="polite" className="mx-auto mt-10 sm:mt-14 min-h-28 flex flex-col items-center gap-3">
        {(groups[letter] || []).map(name => (
          <a key={brandKey(name)} href={`/out?brand=${encodeURIComponent(name)}`}
            className="group inline-flex items-center gap-3 font-editorial-serif text-3xl sm:text-4xl leading-tight text-[#2447E8] no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2447E8]">
            <span>{name}</span>
            <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transform-none" />
          </a>
        ))}
      </div>
    </main>
  );
};
