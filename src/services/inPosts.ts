import type {Reference} from '../shared/inContent';
import { supabase } from './supabase';
export const inCategories = ['Trends','Strategy','Skills','Life'] as const;
export type InCategory = typeof inCategories[number];
export type InPost = { id:string; slug:string; title:string; category:InCategory; excerpt:string; body:string; tags:string[]; published_at:string|null; updated_at:string; content_format?:string; seo_title?:string; meta_description?:string; cover_image?:string; cover_alt?:string; primary_entity?:string; key_takeaways?:string[]; references_json?:Reference[] };
export const categoryPaths: Record<InCategory,string> = {Trends:'marketing-trends',Strategy:'brand-content-strategy',Skills:'writing-skills',Life:'lifestyle'};
export const postUrl = (p:InPost) => `/in/post/${p.slug}`;
export const categoryUrl = (c:InCategory) => `/in/${categoryPaths[c]}`;
export const paragraphs = (body:string) => body.trim().split(/\n\s*\n/).filter(Boolean);
export const slugify = (s:string) => s.toLowerCase().replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export async function listInPosts(admin=false):Promise<InPost[]> {
 if(!supabase) throw new Error('Supabase chưa được cấu hình.');
 let q=supabase.from('in_posts').select('*').order('published_at',{ascending:false,nullsFirst:false}).order('id');
 if(!admin) q=q.not('published_at','is',null).lte('published_at',new Date().toISOString());
 const {data,error}=await q; if(error) throw error; return (data??[]) as InPost[];
}
