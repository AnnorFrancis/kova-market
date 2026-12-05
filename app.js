import './pages-base.js';
import {animatePage} from './motion.js';
import {$,esc,empty,api,toast} from './ui.js';
import {state,chrome,home,collection,product,shopping,imports,service,storeEvents,stopCarousel} from './store.js';
import {requestForm,tracking,showLive,stopPoll,opsEvents} from './operations.js';
let rendering=0;
async function render(){
 const id=++rendering;stopPoll();stopCarousel();$('#main').onsubmit=null;chrome();
 const path=__kovaRoute().replace(/\/$/,'')||'/',u=new URLSearchParams(location.search);
 try{
  const data=await api('/api/catalog');if(id!==rendering)return;Object.assign(state,data);chrome();
  document.title=({'/':'Accra department store','/shop':'Shop all','/saved':'Saved items','/bag':'Shopping bag','/checkout':'Guest checkout','/imports':'Personal import desk','/imports/request':'Request an import','/track':'Track a reference','/desk':'Management desk'}[path]||path.split('/').at(-1))+' | Kova Market';
  if(path==='/'){home();return}
  if(path==='/desk'||path.startsWith('/desk/')||path.startsWith('/track/')){await showLive(path,u);return}
  let html;
  if(path==='/shop'||path==='/saved'){html=collection(u,path.slice(1));if(u.get('q')||u.get('department')||u.get('brand'))document.title=(u.get('q')||u.get('department')||u.get('brand'))+' | Kova Market'}
  else if(path.startsWith('/product/'))html=product(decodeURIComponent(path.slice(9)));
  else if(path==='/bag'||path==='/checkout')html=shopping(path==='/checkout');
  else if(path==='/imports')html=imports();else if(path==='/imports/request')html=requestForm(u.get('item')||'');
  else if(path==='/track')html=tracking();else if(path.startsWith('/service/'))html=service(path.slice(9));
  else html=empty('Page unavailable','Return to the storefront to continue.','/','Visit the storefront');
  $('#main').innerHTML=html;
 }catch(e){if(id===rendering)$('#main').innerHTML=empty('Unable to open this page.',e.message,location.href,'Try again')}finally{if(id===rendering)animatePage($('#main'))}
}
storeEvents(render);opsEvents();
window.addEventListener('storage',e=>{if(e.key==='kova-market/ph-bag'||e.key==='kova-market/ph-saved'){chrome();if(['/bag','/saved'].includes(__kovaRoute()))render()}});
window.addEventListener('pageshow',e=>{if(e.persisted)render()});
await render();

