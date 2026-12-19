import type {InCategory, InPost} from '../services/inPosts.ts';
export const categoryPaths: Record<InCategory,string> = {Trends:'trends',Strategy:'strategy',Skills:'skills',Life:'life'};
export const categoryUrl = (c:InCategory) => `/in/${categoryPaths[c]}`;
export const postUrl = (p:Pick<InPost,'category'|'slug'>) => `${categoryUrl(p.category)}/${p.slug}`;
