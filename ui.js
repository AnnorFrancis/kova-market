import {localApi} from './local-api.js';
export const $=s=>document.querySelector(s);
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const gh=x=>'GH₵ '+Number(x).toLocaleString('en-GH',{maximumFractionDigits:2});
export const date=x=>new Date(x).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
export const enc=encodeURIComponent;
const paths={brand:'<path d="M4 5h4v6l7-6h5l-8 7 8 7h-6l-6-6v6H4z" fill="currentColor" stroke="none"/>',box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',bag:'<path d="M4 8h16l1 13H3L4 8Zm4 0V6a4 4 0 0 1 8 0v2"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',heart:'<path d="M20.8 4.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z"/>',chev:'<path d="m8 10 4 4 4-4"/>',left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',truck:'<path d="M2 5h12v12H2zm12 5h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',pause:'<path d="M9 6v12m6-12v12"/>',play:'<path d="m8 5 10 7-10 7z"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4 12 5 5L20 6"/>',filter:'<path d="M3 7h18M3 17h18"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="16" cy="17" r="2" fill="currentColor"/>',expand:'<path d="M14 3h7v7M3 14v7h7m11-18-7 7M3 21l7-7"/>'};
export const icon=(n,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(paths[n]||'')+'</svg>';
export const btn=(href,label,cl='primary')=>'<a class="button '+cl+'" href="'+esc(href)+'">'+esc(label)+'</a>';
export const title=(k,h,sub='')=>'<div class="pagehead"><div class="kicker">'+esc(k)+'</div><h1>'+esc(h)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>';
export const empty=(h,sub,href,label)=>'<div class="empty">'+icon('box',34)+'<h2>'+esc(h)+'</h2><p>'+esc(sub)+'</p>'+btn(href,label)+'</div>';
export const field=(label,name,attrs='',v='')=>'<label>'+esc(label)+'<input name="'+name+'" '+attrs+' value="'+esc(v)+'"></label>';
export const select=(label,name,vals,current='')=>'<label>'+esc(label)+'<select name="'+name+'">'+vals.map(v=>'<option '+(v===current?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
export const textArea=(label,name,attrs='')=>'<label>'+esc(label)+'<textarea name="'+name+'" '+attrs+' rows="3"></textarea></label>';
export function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
export function local(key,def){try{return JSON.parse(localStorage.getItem('kova-market/ph-'+key))??def}catch{return def}}
export function put(key,val){localStorage.setItem('kova-market/ph-'+key,JSON.stringify(val))}
export async function api(url,data){return localApi(url,data)}
export const formData=f=>Object.fromEntries(new FormData(f));
export function modal(html){const m=$('#modal');m.innerHTML='<button class="round closemodal" aria-label="Close">'+icon('close')+'</button>'+html;m.showModal();m.querySelector('.closemodal').onclick=()=>m.close();m.onclick=e=>{if(e.target===m)m.close()}}
export const trackUrl=r=>'/track?ref='+enc(r.ref)+'&key='+enc(r.token);
export const deptUrl=d=>'/shop?department='+enc(d);
export const productUrl=p=>'/product/'+enc(p.id);
export function photo(p,cl='',eager=false){return '<div class="photo '+cl+'"><img '+(eager?'fetchpriority="high"':'loading="lazy"')+' src="'+esc(p.image)+'" alt="'+esc(p.title)+'" decoding="async"></div>'}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'){let box=e.target.parentElement;box.classList.add('missing');e.target.hidden=true;let n=document.createElement('span');n.className='imagefallback';n.textContent=e.target.alt||'Photo currently unavailable';box.append(n)}},true);

