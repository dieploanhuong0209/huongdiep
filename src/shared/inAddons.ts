import {escapeHtml} from './inContent.ts';
import {renderVisual, type VisualNode} from './inVisual.ts';

export const addonTypes = ['prompt','checklist','template','framework','note'] as const;
export type ContentAddon = {id:string; type:typeof addonTypes[number]; title:string; content:string; copyable:boolean};
export const addonLabels:Record<ContentAddon['type'],string>={prompt:'PROMPT TEMPLATE',checklist:'CHECKLIST',template:'TEMPLATE',framework:'FRAMEWORK',note:'NOTE'};
export function newAddon():ContentAddon{return {id:crypto.randomUUID(),type:'prompt',title:'',content:'[]',copyable:true};}

// Accept only the safe subset of the existing visual editor format.
function tree(body:string):VisualNode[]{
 try{
  const root=JSON.parse(body);if(!Array.isArray(root))return [];
  let count=0;
  const clean=(n:unknown,depth=0):VisualNode[]=>{
   if(++count>30000||depth>60)return [];
   if(typeof n==='string')return [n];
   if(!n||typeof n!=='object')return [];
   const v=n as {tag?:string;children?:unknown[];href?:string};
   if(['img','script','style','iframe','object','embed','svg'].includes(v.tag||''))return [];
   const children=Array.isArray(v.children)?v.children.flatMap(x=>clean(x,depth+1)):[];
   if(['h1','h2','h3','h4','h5','h6'].includes(v.tag||''))return [{tag:'p',children:[{tag:'strong',children}]}];
   if(v.tag==='a')return [{tag:'a',href:v.href,children}];
   if(['p','div','strong','em','b','i','u','s','del','ul','ol','li','br','code'].includes(v.tag||''))return [{tag:v.tag!,children}];
   return children;
  };
  return root.flatMap(n=>clean(n));
 }catch{return [];}
}
export function addonText(body:string):string{
 const read=(nodes:VisualNode[],depth=0):string=>nodes.map(n=>{
  if(typeof n==='string')return n;
  const c=n.children||[];
  if(n.tag==='br')return '\n';
  if(n.tag==='ul'||n.tag==='ol')return '\n'+c.map((li,i)=>{
   if(typeof li==='string')return li.trim()?li:' ';const txt=read(li.children||[],depth+1).trim();return `${'  '.repeat(depth)}${n.tag==='ol'?i+1+'.':'•'} ${txt}\n`;
  }).join('');
  const s=read(c,depth);return ['p','div','li'].includes(n.tag)?s+'\n':s;
 }).join('');
 return read(tree(body)).replace(/\n{3,}/g,'\n\n').trim();
}
export function normalizeAddons(value:unknown):ContentAddon[]{
 if(!Array.isArray(value))return [];
 return value.filter(a=>a&&typeof a.id==='string'&&addonTypes.includes(a.type)&&typeof a.title==='string'&&typeof a.content==='string').map(a=>({id:a.id,type:a.type,title:a.title,content:a.content,copyable:a.copyable!==false}));
}
export function renderAddons(value:unknown):string{
 return normalizeAddons(value).filter(a=>a.title.trim()&&addonText(a.content)).map(a=>{
  const content=renderVisual(JSON.stringify(tree(a.content)));
  const copy=a.copyable?'<button type="button" class="in-addon-copy" data-addon-copy aria-label="Sao chép nội dung">Copy</button>':'';
  return `<aside class="in-addon" aria-label="${escapeHtml(a.title)}" data-addon-text="${escapeHtml(addonText(a.content))}"><div class="in-addon-top"><span class="in-addon-label">${addonLabels[a.type]}</span>${copy}</div><p class="in-addon-title"><strong>${escapeHtml(a.title)}</strong></p><div class="in-addon-content">${content}</div></aside>`;
 }).join('');
}
// Shared by the public page and Admin preview. Only handles Copy buttons in add-ons.
export async function handleAddonCopy(event:{target:EventTarget|null}){
 if(!(event.target instanceof Element))return;
 const button=event.target.closest<HTMLButtonElement>('button[data-addon-copy]');if(!button)return;
 const source=button.closest('.in-addon')?.getAttribute('data-addon-text');if(source==null)return;
 try{await navigator.clipboard.writeText(source);button.textContent='Copied';button.setAttribute('aria-label','Đã sao chép nội dung');}
 catch{button.textContent='Copy failed';button.setAttribute('aria-label','Không sao chép được, hãy chọn nội dung bằng tay');}
 window.setTimeout(()=>{button.textContent='Copy';button.setAttribute('aria-label','Sao chép nội dung');},2000);
}
