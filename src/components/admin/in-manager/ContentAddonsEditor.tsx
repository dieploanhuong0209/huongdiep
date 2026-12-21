import React from 'react';
import {VisualEditor} from './VisualEditor';
import {addonTypes, newAddon, type ContentAddon} from '../../../shared/inAddons';

export function ContentAddonsEditor({value,onChange,disabled=false}:{value:ContentAddon[];onChange:(value:ContentAddon[])=>void;disabled?:boolean}){
 const update=(id:string,patch:Partial<ContentAddon>)=>onChange(value.map(a=>a.id===id?{...a,...patch}:a));
 return <fieldset disabled={disabled} className="border border-stone-200 rounded-sm p-3 space-y-3">
  <legend className="px-1 font-medium text-sm">Content Add-ons ({value.length})</legend>
  <p className="text-xs text-stone-500">Prompt, checklist hoặc tài nguyên bổ trợ. Hiển thị đầy đủ trong khung xám cuối bài; không thuộc nội dung chính.</p>
  {value.map((a,i)=><div key={a.id} className="border border-stone-200 bg-stone-50 p-3 space-y-3">
   <div className="flex justify-between items-center"><span className="text-xs text-stone-500">ADD-ON {i+1}</span><button type="button" className="text-red-700 text-xs" onClick={()=>{if(window.confirm('Xóa nội dung bổ trợ này?'))onChange(value.filter(x=>x.id!==a.id));}}>Xóa</button></div>
   <label className="block text-sm">Loại nội dung<select className="w-full border border-stone-300 bg-white p-2" value={a.type} onChange={e=>update(a.id,{type:e.target.value as ContentAddon['type']})}>{addonTypes.map(t=><option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}</select></label>
   <label className="block text-sm">Tiêu đề<input className="w-full border border-stone-300 bg-white p-2" value={a.title} onChange={e=>update(a.id,{title:e.target.value})}/></label>
   <VisualEditor compact disabled={disabled} value={a.content} format="visual-v1" onChange={content=>update(a.id,{content})}/>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={a.copyable} onChange={e=>update(a.id,{copyable:e.target.checked})}/> Hiển thị nút Copy</label>
  </div>)}
  <button type="button" className="w-full border border-stone-300 py-2 text-sm text-[#2447E8]" onClick={()=>onChange([...value,newAddon()])}>+ Thêm nội dung bổ trợ</button>
 </fieldset>;
}
