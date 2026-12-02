import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { PortfolioData, ProfileData } from '../types/portfolio';
import { InPage } from './InPage';
import { Header } from '../components/Header';
import { CategoryNav } from '../components/CategoryNav';
import { ArticleList } from '../components/ArticleList';
import { BrandKeyboard, brandKey, getArticleBrand } from '../components/BrandKeyboard';

interface PortfolioPageProps {
  data: PortfolioData;
  categoryCounts: Record<string, number>;
}

function OutPage({ data }: { data: PortfolioData }) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [brand, setBrand] = useState(() => new URLSearchParams(window.location.search).get('brand') || '');
  const brandArticles = useMemo(() => brand ? data.articles.filter(article => brandKey(getArticleBrand(article)) === brandKey(brand)) : data.articles, [data.articles, brand]);
  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const article of brandArticles) result[article.category] = (result[article.category] || 0) + 1;
    return result;
  }, [brandArticles]);
  const displayedArticles = useMemo(() => selectedCategory ? brandArticles.filter(article => article.category === selectedCategory) : brandArticles, [brandArticles, selectedCategory]);
  const clearBrand = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('brand');
    window.history.replaceState(window.history.state, '', url);
    setBrand('');
    setSelectedCategory(null);
  };
  return (
    <main>
      {brand && <div className="pt-6 flex items-center gap-3">
        <span className="inline-flex items-center gap-2 bg-[#2447E8]/8 text-[#2447E8] px-3 py-1.5 rounded-sm text-sm font-be-vietnam">
          {brand}
          <button type="button" onClick={clearBrand} aria-label="Clear brand filter" className="cursor-pointer p-1 focus-visible:outline-2 focus-visible:outline-[#2447E8]"><X className="w-3.5 h-3.5" /></button>
        </span>
      </div>}
      <CategoryNav categories={data.categories} selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} categoryCounts={counts} totalCount={brandArticles.length} />
      <ArticleList key={brand} articles={displayedArticles} selectedCategory={selectedCategory} allFormats={data.formats} />
    </main>
  );
}

function MePage({ profile }: { profile: ProfileData }) {
  return <main className="pt-16 sm:pt-24 pb-24 min-h-[62vh] max-w-xl">
    <h2 className="font-editorial-serif text-5xl font-normal mb-8">Me.</h2>
    {profile.bio && <p className="font-be-vietnam text-base leading-loose whitespace-pre-wrap text-stone-700">{profile.bio}</p>}
    <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 font-editorial-mono text-sm text-stone-700">
      {profile.email && <a className="hover:text-[#2447E8]" href={`mailto:${profile.email}`}>Email ↗</a>}
      {profile.facebook && <a className="hover:text-[#2447E8]" href={profile.facebook} target="_blank" rel="noopener noreferrer">Facebook ↗</a>}
      {profile.customLinks?.map((link, index) => <a key={index} className="hover:text-[#2447E8]" href={link.url} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}
    </div>
  </main>;
}

export const PortfolioPage: React.FC<PortfolioPageProps> = ({ data }) => {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const activePath = pathname.startsWith('/in/') ? '/in' : ['/out', '/in', '/me'].includes(pathname) ? pathname : '/';
  const isHome = activePath === '/';
  return (
    <div className="min-h-screen bg-[#fafaf9] text-[#1c1917] selection:bg-[#2447E8]/15 selection:text-[#2447E8]">
      <div className={`max-w-4xl mx-auto px-5 sm:px-8 md:px-12 ${isHome ? 'flex h-dvh min-h-[580px] flex-col' : ''}`}>
        <div className={isHome ? 'shrink-0' : undefined}>
          <Header profile={data.profile} activePath={activePath} />
        </div>
        {activePath === '/' && <BrandKeyboard articles={data.articles} />}
        {activePath === '/out' && <OutPage data={data} />}
        {activePath === '/in' && <InPage author={data.profile.name || 'Hương Diệp'} />}
        {activePath === '/me' && <MePage profile={data.profile} />}
        

<footer className="pt-8 pb-16 border-t border-stone-200/60 font-editorial-mono text-xs text-stone-600">
  {activePath === '/out' && (
    <p className="font-be-vietnam text-xs text-stone-500 leading-relaxed mb-4">
      Các bài viết và dự án được giới thiệu nhằm thể hiện quá trình hoạt động chuyên môn. Bản quyền thuộc về các chủ sở hữu tương ứng.
    </p>
  )}
  <p>© {new Date().getFullYear()} {data.profile.name || 'Hương Diệp'}.</p>
</footer>


      </div>
    </div>
  );
};
