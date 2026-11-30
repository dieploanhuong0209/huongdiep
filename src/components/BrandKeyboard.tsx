import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { Article } from '../types/portfolio';

const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const brandLinkClass = [
  'group inline-flex max-w-full items-center justify-center gap-[10px]',
  'font-be-vietnam text-[18px] font-normal leading-[22px]',
  'text-center text-[#2447E8] no-underline',
  'focus-visible:outline-2 focus-visible:outline-offset-4',
  'focus-visible:outline-[#2447E8]',
].join(' ');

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
  const listRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({ up: false, down: false });
  const updateScrollState = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const up = el.scrollTop > 2;
    const down = el.scrollHeight - el.clientHeight - el.scrollTop > 2;
    setScrollState(old => old.up === up && old.down === down ? old : { up, down });
  }, []);
  const moveList = (direction: number) => {
    const el = listRef.current;
    if (!el) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ top: direction * Math.max(48, el.clientHeight * 0.8), behavior: reducedMotion ? 'auto' : 'smooth' });
  };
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

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = 0;
    updateScrollState();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollState) : null;
    observer?.observe(el);
    if (contentRef.current) observer?.observe(contentRef.current);
    window.addEventListener('resize', updateScrollState);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateScrollState);
    };
  }, [letter, groups, updateScrollState]);

  const chooseLetter = useCallback((key: string) => {
    setLetter(key);
    const url = new URL(window.location.href);
    if (key) url.searchParams.set('letter', key);
    else url.searchParams.delete('letter');
    window.history.replaceState(window.history.state, '', url);
  }, []);

  const clearSelection = useCallback(() => {
    chooseLetter('');
    // Remove focus from the selected virtual key or brand, not from unrelated controls.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused.closest('[data-brand-keyboard-action]')) {
      focused.blur();
    }
  }, [chooseLetter]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.repeat) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.matches('input, textarea, select') || target.isContentEditable)) return;
      if (event.key === 'Escape') {
        if (letter || (document.activeElement instanceof HTMLElement && document.activeElement.closest('[data-brand-keyboard-action]'))) {
          event.preventDefault();
          clearSelection();
        }
        return;
      }
      const key = event.key.toUpperCase();
      if (/^[A-Z]$/.test(key) && groups[key]?.length) chooseLetter(key);
    };
    const onOutsidePointer = (event: PointerEvent) => {
      if (!letter || !(event.target instanceof Element)) return;
      // Empty space anywhere on the home page resets the selection.
      // Leave brand links, navigation and other interactive controls alone.
      if (event.target.closest('[data-brand-keyboard-action], a, button, input, textarea, select, label, [role="button"], [contenteditable]')) return;
      // Do not reset while the user is interacting with an overflowing list,
      // including its scrollbar or touch scrolling between rows.
      const list = event.target.closest('[data-brand-list-scroll]');
      if (list && list.scrollHeight > list.clientHeight + 2) return;
      clearSelection();
    };
    const onPop = () => setLetter(readLetter());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPop);
    document.addEventListener('pointerdown', onOutsidePointer);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('pointerdown', onOutsidePointer);
    };
  }, [groups, letter, chooseLetter, clearSelection]);

  return (
    <main className="flex flex-1 min-h-0 flex-col pt-[clamp(16px,7vh,80px)] pb-2">
      <div role="group" aria-label="Browse brands alphabetically" className="mx-auto w-full max-w-[680px] shrink-0 space-y-2 sm:space-y-3">
        {rows.map(row => (
          <div key={row} className="flex justify-center gap-1 sm:gap-2">
            {row.split('').map(key => {
              const available = Boolean(groups[key]?.length);
              const keyClass = [
                'group flex aspect-square w-[9%] max-w-[60px]',
                'items-center justify-center bg-transparent border-0',
                'font-be-vietnam text-xl sm:text-3xl font-normal',
                'transition-colors duration-200 motion-reduce:transition-none',
                'focus-visible:outline-2 focus-visible:outline-offset-2',
                'focus-visible:outline-[#2447E8]',
                !available ? 'text-stone-300 cursor-default' :
                  letter === key ? 'text-[#2447E8] cursor-pointer' :
                    'text-stone-900 hover:text-[#2447E8] cursor-pointer',
              ].join(' ');
              const glyphClass = available
                ? 'inline-block transition-transform duration-200 ease-out group-hover:scale-[1.15] motion-reduce:transform-none motion-reduce:transition-none'
                : 'inline-block';
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!available}
                  aria-label={`${key}${available ? '' : ' — no brands'}`}
                  aria-pressed={letter === key}
                  data-brand-keyboard-action
                  onClick={() => letter === key ? clearSelection() : chooseLetter(key)}
                  className={keyClass}
                >
                  <span className={glyphClass}>{key}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {/* The available height is determined by the viewport, not the brand count. */}
      <div className="mt-[clamp(20px,4vh,48px)] flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <div ref={listRef} data-brand-list-scroll onScroll={updateScrollState}
            role="region" aria-label="Brands for selected letter"
            aria-live="polite"
            className="mx-auto w-full max-w-[680px] min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div ref={contentRef} className="flex flex-col items-center gap-6 py-2">
              {(groups[letter] || []).map(name => (
                <a
                  key={brandKey(name)}
                  data-brand-keyboard-action="true"
                  href={'/out?brand=' + encodeURIComponent(name)}
                  className={brandLinkClass}
                >
                  <span className="min-w-0 break-words">{name}</span>
                  <ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-[10px] w-[10px] shrink-0 text-[#A8A29E] transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transform-none" />
                </a>
              ))}
            </div>
          </div>
        </div>
        {/* Reserve this space so scroll indicators never move the footer. */}
        <div className="flex h-8 shrink-0 items-center justify-center gap-3">
          {scrollState.up && <button type="button" data-brand-keyboard-action aria-label="Scroll brands up" onClick={() => moveList(-1)} className="inline-flex h-8 w-8 items-center justify-center text-stone-400 hover:text-[#2447E8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2447E8]"><ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} /></button>}
          {scrollState.down && <button type="button" data-brand-keyboard-action aria-label="Scroll brands down" onClick={() => moveList(1)} className="inline-flex h-8 w-8 items-center justify-center text-stone-400 hover:text-[#2447E8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2447E8]"><ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} /></button>}
        </div>
      </div>
    </main>
  );
};
