import {renderAddons} from './inAddons.ts';
import {renderVisual} from './inVisual.ts';
import {escapeHtml,renderBody,renderReferences,safeUrl} from './inContent.ts';
import {postUrl} from './inRoutes.ts';
import type {InPost} from '../services/inPosts.ts';
export const origin='https://huongdiep.me';
export function articleBody(p:InPost){return (p.content_format==='visual-v1'?renderVisual(p.body):renderBody(p.body,p.content_format==='rich-v1'))+((p.key_takeaways||[]).length?'<section><h2>Điểm chính</h2><ul>'+p.key_takeaways!.map(t=>'<li>'+escapeHtml(t)+'</li>').join('')+'</ul></section>':'')+renderAddons(p.content_addons)+renderReferences(p.references_json);}
export function articleSchema(p:InPost,author='Hương Diệp'){
 const url=origin+postUrl(p);const image=safeUrl(p.cover_image||'');return {'@context':'https://schema.org','@type':'BlogPosting','@id':url+'#article',mainEntityOfPage:url,headline:p.title,description:p.excerpt,author:{'@type':'Person','@id':origin+'/#person',name:author,url:origin+'/me'},datePublished:p.published_at,dateModified:p.updated_at,articleSection:p.category,inLanguage:'vi',...(image?{image:new URL(image,origin).href}:{}),...(p.primary_entity?{about:{'@type':'Thing',name:p.primary_entity}}:{}),...((p.references_json||[]).length?{citation:p.references_json!.filter(r=>safeUrl(r.url)).map(r=>new URL(r.url,origin).href)}:{})};
}
export function safeJson(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c');}
