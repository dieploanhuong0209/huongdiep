/** Client adapter for the Vercel article metadata API. */
export interface ArticleMetadataResult {
  title?: string;
  headline?: string;
  brand?: string;
  publisher?: string;
  date?: string;
  category?: string;
  format?: string;
  summary?: string;
  aiScanned?: boolean;
  status?: 'complete' | 'partial';
  needsReview?: string[];
}

const text = (value: unknown): string => typeof value === 'string' ? value.trim() : '';

export async function fetchRealArticleMetadata(targetUrl: string, signal?: AbortSignal): Promise<ArticleMetadataResult> {
  const input = targetUrl.trim();
  if (!input) throw new Error('Vui lòng nhập đường link bài báo.');
  const url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Đường link không hợp lệ.');
  }
  const res = await fetch(`/api/fetch-metadata?url=${encodeURIComponent(url.href)}`, { signal, cache: 'no-store' });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.success === false) {
    throw new Error(text(data?.error) || `Không thể đọc bài báo (HTTP ${res.status}).`);
  }
  const headline = text(data.headline) || text(data.title);
  if (!headline) throw new Error('Không tìm thấy tiêu đề bài báo.');
  const publisher = text(data.publisher);
  const brand = text(data.brand).toLocaleLowerCase('vi') === publisher.toLocaleLowerCase('vi') ? '' : text(data.brand);
  const date = /^(0[1-9]|1[0-2])\/\d{4}$/.test(text(data.date)) ? text(data.date) : '';
  const category = text(data.category);
  const format = text(data.format);
  const summary = text(data.summary);
  const missing = Object.entries({ brand, publisher, date, category, format, summary }).filter(([, value]) => !value).map(([key]) => key);
  const needsReview = [...new Set([...missing, ...(Array.isArray(data.needsReview) ? data.needsReview.filter((v: unknown): v is string => typeof v === 'string') : [])])];
  return {
    headline, title: formatBrandAndTitle(brand, headline), brand, publisher, date, category, format, summary,
    aiScanned: data.aiScanned === true,
    status: needsReview.length || data.status === 'partial' ? 'partial' : 'complete',
    needsReview,
  };
}

// Keep exports compatible with existing callers; never infer a brand from a publisher or URL.
export function detectBrandFromText(_text = '', _publisher = '', _url = ''): string {
  return '';
}

export function cleanExtractedTitle(rawTitle = ''): string {
  return rawTitle.trim();
}

export function formatBrandAndTitle(brand: string, headline: string): string {
  const name = brand.trim();
  const title = cleanExtractedTitle(headline);
  if (!name) return title;
  if (!title) return name;
  const prefix = `${name} | `;
  return title.toLocaleLowerCase('vi').startsWith(prefix.toLocaleLowerCase('vi')) ? title : `${prefix}${title}`;
}
