// Shared safe renderer: raw HTML is always escaped, on both client and server.
export const escapeHtml = (s: string) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function safeUrl(value: string): string {
 const s = String(value ?? '').trim();
 if (/^\/(?![/\\])[^\\\s]*$/.test(s) || /^#[\w-]+$/.test(s)) return s;
 try { const u = new URL(s); return ['https:','http:'].includes(u.protocol) && !u.username && !u.password ? u.href : ''; } catch { return ''; }
}
function inline(s: string): string {
 const pattern = /(!?\[([^\]\n]*)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|__([^_\n]+)__|~~([^~\n]+)~~)/g;
 let result = '', end = 0;
 for (const m of s.matchAll(pattern)) {
  result += escapeHtml(s.slice(end,m.index)); end = m.index! + m[0].length;
  if (m[2] !== undefined) { const url = safeUrl(m[3]); result += !url ? escapeHtml(m[0]) : m[0].startsWith('!') ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(m[2])}" loading="lazy" decoding="async" />` : `<a href="${escapeHtml(url)}">${escapeHtml(m[2])}</a>`; }
  else { const tag = m[4] !== undefined ? 'strong' : m[5] !== undefined ? 'em' : m[6] !== undefined ? 'u' : 'del'; result += `<${tag}>${escapeHtml(m[4] ?? m[5] ?? m[6] ?? m[7])}</${tag}>`; }
 }
 return result + escapeHtml(s.slice(end));
}
export function renderBody(body: string, rich = false): string {
 if (!rich) return body.trim().split(/\n\s*\n/).filter(Boolean).map(p=>p.startsWith('## ')?`<h2>${escapeHtml(p.slice(3))}</h2>`:`<p>${escapeHtml(p).replace(/\n/g,'<br />')}</p>`).join('');
 const lines = body.replace(/\r/g,'').split('\n'); let html='', i=0;
 while(i<lines.length){ const line=lines[i].trim(); if(!line){i++;continue;}
 const heading=line.match(/^(#{2,4})\s+(.+)$/); if(heading){const n=heading[1].length;html+=`<h${n}>${inline(heading[2])}</h${n}>`;i++;continue;}
 if(line==='---'){html+='<hr />';i++;continue;}
 const img=line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/); if(img){const url=safeUrl(img[2]); if(url){const caption=lines[i+1]?.match(/^Caption:\s*(.+)$/);html+=`<figure><img src="${escapeHtml(url)}" alt="${escapeHtml(img[1])}" loading="lazy" decoding="async" />${caption?`<figcaption>${inline(caption[1])}</figcaption>`:''}</figure>`;i+=caption?2:1;continue;}}
 const list=line.match(/^(-|\d+\.)\s+/); if(list){const ordered=list[1]!=='-';const re=ordered?/^\d+\.\s+/:/^-\s+/;const tag=ordered?'ol':'ul';html+=`<${tag}>`;while(i<lines.length&&re.test(lines[i].trim()))html+=`<li>${inline(lines[i++].trim().replace(re,''))}</li>`;html+=`</${tag}>`;continue;}
 if(line.startsWith('> ')){html+=`<blockquote>${inline(line.slice(2))}</blockquote>`;i++;continue;}
 html+=`<p>${inline(line)}</p>`;i++;
 }return html;
}
export type Reference = {title:string;url:string;publisher:string;date:string};
export function renderReferences(refs: Reference[] = []): string {
 const valid=refs.filter(r=>r.title&&safeUrl(r.url));return valid.length?`<section><h2>Nguồn tham chiếu</h2><ol>${valid.map(r=>`<li><a href="${escapeHtml(safeUrl(r.url))}">${escapeHtml(r.title)}</a>${r.publisher?' — '+escapeHtml(r.publisher):''}${r.date?' ('+escapeHtml(r.date)+')':''}</li>`).join('')}</ol></section>`:'';
}
