import React, { useState, useRef, useEffect } from 'react';
import { Article } from '../../types/portfolio';
import { storage } from '../../services/storage';
import { fetchRealArticleMetadata, formatBrandAndTitle } from '../../services/fetchArticleMetadata';
import { Plus, Wand2, ArrowUpRight, Check, AlertCircle, Loader2 } from 'lucide-react';

interface QuickAddFormProps {
  categories: string[];
  formats: string[];
  onAddArticle: (article: Omit<Article, 'id' | 'createdAt'>) => void;
  onSuccessNotice?: (msg: string) => void;
}

// Normalize article links so URL variations with tracking parameters
// (such as utm_source or fbclid) are treated as the same article.
const normalizeArticleUrl = (value: string): string => {
  try {
    const parsed = new URL(value.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    const params = Array.from(parsed.searchParams.entries())
      .filter(([key]) => !/^utm_/i.test(key) && !['fbclid', 'gclid', 'mc_cid', 'mc_eid'].includes(key.toLowerCase()))
      .sort(([keyA, valA], [keyB, valB]) => keyA.localeCompare(keyB) || valA.localeCompare(valB));
    const query = new URLSearchParams(params).toString();
    return `${host}${pathname}${query ? `?${query}` : ''}`.toLowerCase();
  } catch {
    return value.trim().replace(/\/+$/, '').toLowerCase();
  }
};

const normalizeArticleTitle = (value: string): string =>
  value.trim().toLocaleLowerCase('vi').replace(/\s+/g, ' ');

export const QuickAddForm: React.FC<QuickAddFormProps> = ({
  categories,
  formats,
  onAddArticle,
  onSuccessNotice,
}) => {
  const [url, setUrl] = useState('');
  const [brand, setBrand] = useState('');
  const [headline, setHeadline] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('');
  const [customFormat, setCustomFormat] = useState('');
  const [isCustomFormat, setIsCustomFormat] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [isCustomCategory, setIsCustomCategory] = useState(false);

  const [date, setDate] = useState('');
  const [publisher, setPublisher] = useState('');
  const [summary, setSummary] = useState('');

  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
  const [metadataSuccessMsg, setMetadataSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const [savedArticles, setSavedArticles] = useState<Article[]>(() => storage.getData().articles);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);

  const scanRef = useRef<AbortController | null>(null);
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  useEffect(() => {
    const refreshSavedArticles = () => setSavedArticles(storage.getData().articles);
    window.addEventListener('portfolio_data_updated', refreshSavedArticles);
    window.addEventListener('storage', refreshSavedArticles);
    return () => {
      window.removeEventListener('portfolio_data_updated', refreshSavedArticles);
      window.removeEventListener('storage', refreshSavedArticles);
      scanRef.current?.abort();
    };
  }, []);

  const normalizedUrl = normalizeArticleUrl(url);
  const duplicateByUrl = url.trim()
    ? savedArticles.find((article) => article.url && normalizeArticleUrl(article.url) === normalizedUrl)
    : undefined;
  const currentTitle = brand.trim() && headline.trim()
    ? formatBrandAndTitle(brand.trim(), headline.trim())
    : headline.trim();
  const duplicateByTitle = currentTitle && !duplicateByUrl
    ? savedArticles.find((article) => normalizeArticleTitle(article.title) === normalizeArticleTitle(currentTitle))
    : undefined;

  // Computes the mandatory "Thương hiệu | Tiêu đề bài viết" format
  const computedDisplayTitle = () => {
    if (!brand.trim() && !headline.trim()) return '';
    return formatBrandAndTitle(brand.trim() || 'Thương hiệu', headline.trim() || 'Tiêu đề bài viết');
  };

  // Scan only on explicit request. Changing URL invalidates the previous scan.
  const handleUrlChange = (newUrl: string) => {
    scanRef.current?.abort();
    scanRef.current = null;
    setIsLoadingMetadata(false);
    setUrl(newUrl);
    setError(null);
    setMetadataSuccessMsg(null);
    setReviewMsg(null);
    setBrand(''); setHeadline(''); setPublisher(''); setDate(''); setSummary('');
    setSelectedCategory(''); setSelectedFormat('');
    setCustomCategory(''); setCustomFormat('');
    setIsCustomCategory(false); setIsCustomFormat(false);
  };

  const handleManualFetch = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!url.trim() || isLoadingMetadata || duplicateByUrl) return;
    const controller = new AbortController();
    scanRef.current?.abort();
    scanRef.current = controller;
    setIsLoadingMetadata(true);
    setMetadataSuccessMsg(null);
    setReviewMsg(null);
    setError(null);
    try {
      const data = await fetchRealArticleMetadata(url, controller.signal);
      if (controller.signal.aborted || scanRef.current !== controller) return;
      const match = (value: string | undefined, options: string[]) =>
        options.find(option => option.trim().toLocaleLowerCase('vi') === value?.trim().toLocaleLowerCase('vi')) || '';
      const category = match(data.category, categories);
      const format = match(data.format, formats);
      setHeadline(old => old || data.headline || data.title || '');
      setBrand(old => old || data.brand || '');
      setPublisher(old => old || data.publisher || '');
      setDate(old => old || data.date || '');
      if (!isCustomCategory) setSelectedCategory(old => old || category);
      if (!isCustomFormat) setSelectedFormat(old => old || format);
      setSummary(old => old || data.summary || '');
      const labels: Record<string, string> = {brand: 'Thương hiệu', date: 'Ngày đăng', publisher: 'Tên báo', category: 'Ngành hàng', format: 'Định dạng', summary: 'Tóm tắt'};
      const review = new Set(data.needsReview || []);
      if (!category) review.add('category');
      if (!format) review.add('format');
      if (review.size || data.status === 'partial' || !data.aiScanned) {
        setReviewMsg(`Đã đọc được một phần thông tin. ${data.aiScanned ? '' : 'Gemini chưa trả về kết quả phân tích. '}Vui lòng kiểm tra: ${[...review].map(key => labels[key] || key).join(', ') || 'các trường thông tin'}. Các trường đã nhập được giữ nguyên.`);
      } else {
        setMetadataSuccessMsg('Đã đọc bài viết và nhận đề xuất từ AI. Vui lòng kiểm tra trước khi lưu. Các trường đã nhập được giữ nguyên.');
      }
    } catch (err) {
      if (!controller.signal.aborted && scanRef.current === controller) setError(err instanceof Error ? err.message : 'Không thể đọc bài báo. Bạn có thể nhập thủ công.');
    } finally {
      if (scanRef.current === controller) {
        scanRef.current = null;
        setIsLoadingMetadata(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCheckingDuplicate || isLoadingMetadata) return;
    if (!url.trim()) {
      setError('Vui lòng nhập Link bài viết');
      return;
    }
    if (!headline.trim()) {
      setError('Vui lòng nhập Tiêu đề bài viết');
      return;
    }

    const currentBrand = brand.trim();
    if (!currentBrand) { setError('Vui lòng xác nhận thương hiệu.'); return; }
    // Bắt buộc chuẩn hóa định dạng: “Thương hiệu | Tiêu đề bài viết”
    const finalTitle = formatBrandAndTitle(currentBrand, headline.trim());

    const formattedDate = date.trim();
    if (!/^(0[1-9]|1[0-2])\/\d{4}$/.test(formattedDate)) { setError('Vui lòng nhập ngày xuất bản theo MM/YYYY.'); return; }

    const finalFormat = (isCustomFormat ? customFormat.trim() : selectedFormat);
    const finalCategory = (isCustomCategory ? customCategory.trim() : selectedCategory);

    if (!finalFormat) {
      setError('Vui lòng chọn hoặc nhập định dạng bài viết');
      return;
    }
    if (!finalCategory) {
      setError('Vui lòng chọn hoặc nhập chuyên mục bài viết');
      return;
    }

    setIsCheckingDuplicate(true);
    try {
      // Recheck before saving, in case the article was added from another device.
      const serverData = await storage.syncFromServer();
      const latestArticles = serverData?.articles || storage.getData().articles;
      setSavedArticles(latestArticles);

      const existingLink = latestArticles.find((article) =>
        article.url && normalizeArticleUrl(article.url) === normalizeArticleUrl(url)
      );
      if (existingLink) {
        setError(`Bài viết đã tồn tại trong portfolio: "${existingLink.title}". Vui lòng kiểm tra trước khi nhập lại.`);
        return;
      }

      onAddArticle({
        title: finalTitle,
        brand: currentBrand,
        url: url.trim(),
        format: finalFormat,
        category: finalCategory,
        date: formattedDate,
        publisher: publisher.trim() || undefined,
        summary: summary.trim() || undefined,
      });
    } catch {
      setError('Chưa thể kiểm tra bài trùng trên Supabase. Vui lòng thử lại khi kết nối ổn định.');
      return;
    } finally {
      setIsCheckingDuplicate(false);
    }

    // Reset form
    setUrl('');
    setBrand('');
    setHeadline('');
    setPublisher('');
    setSummary('');
    setIsCustomFormat(false);
    setCustomFormat('');
    setIsCustomCategory(false);
    setCustomCategory('');
    setDate('');
    setSelectedCategory('');
    setSelectedFormat('');
    setReviewMsg(null);
    setJustAdded(true);
    setError(null);
    setMetadataSuccessMsg(null);

    if (onSuccessNotice) {
      onSuccessNotice(`Đã gửi yêu cầu thêm: "${finalTitle}"`);
    }

    setTimeout(() => {
      setJustAdded(false);
    }, 3000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded-sm font-sans">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {duplicateByUrl && (
        <div role="alert" className="flex items-start gap-2 p-3 text-xs bg-amber-50 text-amber-900 border border-amber-300 rounded-sm font-sans">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <div>
            <strong>Bài viết này đã có trong portfolio.</strong>
            <p className="mt-1">{duplicateByUrl.title}</p>
            <a href={duplicateByUrl.url} target="_blank" rel="noopener noreferrer" className="underline mt-1 inline-block">Xem bài đã lưu</a>
          </div>
        </div>
      )}

      {duplicateByTitle && (
        <div role="status" className="flex items-start gap-2 p-3 text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded-sm font-sans">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Tiêu đề này có thể đã tồn tại: “{duplicateByTitle.title}”. Hãy kiểm tra trước khi lưu; các URL khác nhau vẫn được phép đăng.</span>
        </div>
      )}

      {metadataSuccessMsg && (
        <div className="flex items-center gap-2 p-3 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-sm font-sans animate-in fade-in">
          <Check className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{metadataSuccessMsg}</span>
        </div>
      )}

      {reviewMsg && (
        <div role="status" className="p-3 text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded-sm">{reviewMsg}</div>
      )}

      {justAdded && (
        <div className="flex items-center gap-2 p-3 text-xs bg-stone-900 text-stone-100 rounded-sm font-sans animate-in fade-in">
          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>Đã gửi bài viết vào quy trình lưu. Vui lòng kiểm tra danh sách bài viết.</span>
        </div>
      )}

      {/* 1. URL input with Real Article Title Scraper */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block font-editorial-mono text-xs uppercase tracking-wider text-stone-700 font-medium">
            Link bài viết (URL) <span className="text-red-500">*</span>
          </label>

          <button
            type="button"
            onClick={handleManualFetch}
            disabled={isLoadingMetadata || !url.trim() || Boolean(duplicateByUrl) || isCheckingDuplicate}
            className="inline-flex items-center gap-1.5 text-[11px] font-editorial-mono text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-200 disabled:opacity-40 px-2.5 py-1 rounded transition-colors cursor-pointer"
            title="Đọc bài báo và đề xuất thông tin bằng AI"
          >
            {isLoadingMetadata ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-stone-800" />
                <span>AI đang đọc bài viết...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5 text-stone-800" />
                <span>AI quét bài & tự động điền</span>
              </>
            )}
          </button>
        </div>

        <div className="relative">
          <input
            type="url"
            required
            placeholder="Dán link bài viết (VD: https://kenh14.vn/... hoặc https://vnexpress.net/...)"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            disabled={isCheckingDuplicate}
            className="w-full px-3.5 py-2.5 text-sm font-sans bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900 transition-colors placeholder-stone-400"
          />
          {isLoadingMetadata && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-xs text-stone-500 font-editorial-mono">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Đang đọc bài viết...</span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Mandatory Format: Brand & Article Title Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Brand */}
        <div className="sm:col-span-1">
          <label className="block font-editorial-mono text-xs uppercase tracking-wider text-stone-700 font-medium mb-1.5">
            Thương hiệu (Brand) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="VD: L'Oréal Paris, Toyota, P/S..."
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="w-full px-3 py-2 text-sm font-sans bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900 font-medium"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {["L'Oréal Paris", 'Toyota', 'Mazda', 'P/S', 'BIDV', 'Heineken', 'PNJ', 'Shopee'].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBrand(b)}
                className="text-[10px] font-editorial-mono px-1.5 py-0.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xs transition-colors cursor-pointer"
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        {/* Headline */}
        <div className="sm:col-span-2">
          <label className="block font-editorial-mono text-xs uppercase tracking-wider text-stone-700 font-medium mb-1.5">
            Tiêu đề bài viết <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="VD: Sự kiện Chính Nữ - The Celebration Night 2026 lan tỏa cảm hứng..."
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full px-3 py-2 text-sm font-be-vietnam bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900"
          />
        </div>
      </div>

      {/* Mandatory Display Preview Alert */}
      <div className="p-3 bg-stone-100/90 border border-stone-200 rounded-sm">
        <span className="font-editorial-mono text-[11px] uppercase tracking-wider text-stone-500 block mb-1">
          Bắt buộc hiển thị trên website theo dạng &ldquo;Thương hiệu | Tiêu đề bài viết&rdquo;:
        </span>
        <div className="font-be-vietnam font-medium text-stone-900 text-sm">
          {computedDisplayTitle() || 'Thương hiệu | Tiêu đề bài viết'}
        </div>
      </div>

      {/* 3. Format Selection */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block font-editorial-mono text-xs uppercase tracking-wider text-stone-700 font-medium">
            Định dạng bài viết (Format) <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setIsCustomFormat(!isCustomFormat);
              if (!isCustomFormat) setCustomFormat('');
            }}
            className="text-[11px] font-editorial-mono text-stone-500 hover:text-stone-900 cursor-pointer underline underline-offset-2"
          >
            {isCustomFormat ? '← Chọn định dạng có sẵn' : '+ Nhập định dạng khác'}
          </button>
        </div>

        {isCustomFormat ? (
          <input
            type="text"
            required
            placeholder="Nhập định dạng mới (VD: Case Study, Ghostwriting, Whitepaper...)"
            value={customFormat}
            onChange={(e) => setCustomFormat(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900"
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {formats.map((fmt) => {
              const isSelected = selectedFormat === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setSelectedFormat(fmt)}
                  className={`px-3 py-1.5 text-xs font-editorial-mono rounded-sm border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-stone-900 text-stone-100 border-stone-900 font-medium'
                      : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500 hover:bg-stone-50'
                  }`}
                >
                  {fmt}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Publisher & Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Publisher */}
        <div>
          <label className="block font-editorial-mono text-xs uppercase tracking-wider text-stone-700 font-medium mb-1.5">
            Tên báo / Nền tảng
          </label>
          <input
            type="text"
            placeholder="VD: Kenh14, VnExpress, Brands Vietnam..."
            value={publisher}
            onChange={(e) => setPublisher(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900 placeholder-stone-400 font-be-vietnam"
          />
        </div>

        {/* Date MM/YYYY */}
        <div>
          <label className="block font-editorial-mono text-xs uppercase tracking-wider text-stone-700 font-medium mb-1.5">
            Thời gian xuất bản (MM/YYYY) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            pattern="^(0[1-9]|1[0-2])\/\d{4}$"
            placeholder="MM/YYYY (VD: 10/2026)"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900 font-editorial-mono"
          />
        </div>
      </div>

      {/* 5. Category Selection */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block font-editorial-mono text-xs uppercase tracking-wider text-stone-700 font-medium">
            Chuyên mục (Category) <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setIsCustomCategory(!isCustomCategory);
              if (!isCustomCategory) setCustomCategory('');
            }}
            className="text-[11px] font-editorial-mono text-stone-500 hover:text-stone-900 cursor-pointer underline underline-offset-2"
          >
            {isCustomCategory ? '← Chọn có sẵn' : '+ Thêm mới'}
          </button>
        </div>

        {isCustomCategory ? (
          <input
            type="text"
            required
            placeholder="VD: Beauty & Personal Care, Automotive..."
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900"
          />
        ) : (
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900 font-sans"
          >
            <option value="">-- Chọn ngành hàng --</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 6. Summary / Notes */}
      <div>
        <label className="block font-editorial-mono text-xs uppercase tracking-wider text-stone-700 font-medium mb-1.5">
          Ghi chú / Tóm tắt bài viết (Tùy chọn)
        </label>
        <textarea
          rows={2}
          placeholder="Tóm tắt góc tiếp cận nội dung và cách lồng ghép thương hiệu..."
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-sm focus:bg-white focus:outline-hidden focus:border-stone-900 placeholder-stone-400 font-be-vietnam"
        />
      </div>

      {/* 7. Live Preview Card */}
      {(headline || url) && (
        <div className="p-4 bg-stone-100/70 border border-dashed border-stone-300 rounded-sm">
          <div className="text-[11px] font-editorial-mono uppercase tracking-wider text-stone-500 mb-2">
            Xem trước hiển thị trên trang web:
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2 border-y border-stone-200">
            <div className="flex items-baseline gap-4 min-w-0">
              <span className="font-editorial-mono text-xs text-stone-500 shrink-0">
                {date || 'MM/YYYY'}
              </span>
              <div>
                <span className="font-be-vietnam text-sm text-stone-900 block font-normal leading-snug">
                  {computedDisplayTitle()}
                </span>
                {publisher && (
                  <span className="font-editorial-mono text-[11px] text-stone-500 block mt-0.5">
                    {publisher}
                  </span>
                )}
              </div>
            </div>
            <div className="inline-flex items-center gap-1 font-editorial-mono text-xs text-stone-500 shrink-0">
              <span>{(isCustomFormat ? customFormat : selectedFormat) || 'Format'}</span>
              <ArrowUpRight className="w-3 h-3" />
            </div>
          </div>
        </div>
      )}

      {/* 8. Action Button */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={Boolean(duplicateByUrl) || isCheckingDuplicate || isLoadingMetadata}
          className="w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed text-stone-100 text-xs font-editorial-mono uppercase tracking-widest font-medium rounded-sm transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
        >
          {isCheckingDuplicate ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          <span>{duplicateByUrl ? 'Bài viết đã tồn tại' : isCheckingDuplicate ? 'Đang kiểm tra bài trùng...' : 'Thêm bài viết & Cập nhật lên Portfolio'}</span>
        </button>
      </div>
    </form>
  );
};
