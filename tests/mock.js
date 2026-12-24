// Stand-in for the page's runtime, following the documented db and user contracts, with switches for failure.
(()=>{
const T=window.__T=window.__T||{delay:40,offline:false,store:{},log:[],never:false,noDb:false,cacheFirst:false};
try{const s=localStorage.getItem('mockstore');if(s)T.store=JSON.parse(s)}catch{}
const persist=()=>{try{localStorage.setItem('mockstore',JSON.stringify(T.store))}catch{}};
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
const copy=o=>o===undefined?undefined:freeze(JSON.parse(JSON.stringify(o)));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pending={};                       // writes shown at once, confirmed later
const view=()=>{const v={...T.store};for(const p in pending)if(pending[p]===null)delete v[p];else v[p]=pending[p];return v};
const listeners=new Set();
const seg=(p,even)=>{const n=p.split('/').length;if(!/^[\w\-.~:@+/]+$/.test(p)||(n%2===0)!==even)throw new TypeError('bad path '+p+' ('+n+' segments)')};
const own=p=>{if(p.startsWith('data/users/')&&!p.startsWith('data/users/u_me'))throw{code:'invalid_argument',message:'not yours'}};
const snap=(p,cache)=>{const d=view()[p];return freeze({id:p.split('/').pop(),exists:d!==undefined,data:()=>copy(d),metadata:{fromCache:!!cache,hasPendingWrites:p in pending}})};
const qsnap=(q,cache)=>{const v=view();let ds=Object.keys(v).filter(p=>p.startsWith(q.path+'/')&&p.split('/').length===q.path.split('/').length+1).map(p=>snap(p,cache));
if(q.ord)ds.sort((a,b)=>{const x=a.data()[q.ord],y=b.data()[q.ord];return(x<y?-1:x>y?1:0)*(q.dir==='desc'?-1:1)});else ds.sort((a,b)=>a.id<b.id?-1:1);
return{docs:ds.slice(0,q.lim||1e9),size:ds.length,empty:!ds.length,docChanges:()=>[],metadata:{fromCache:!!cache,hasPendingWrites:false}}};
const fire=()=>{for(const l of listeners)l()};T.fire=fire;
const write=async(p,d)=>{T.log.push([d===null?'delete':'set',p,d&&JSON.parse(JSON.stringify(d))]);own(p);
if(T.fail)throw{code:T.fail,message:'forced'};
if(d!==null&&(typeof d!=='object'||Array.isArray(d)))throw{code:'invalid_argument'};
if(p in pending)T.overlap=(T.overlap||0)+1;
pending[p]=d;fire();await sleep(T.delay);
if(T.offline){delete pending[p];fire();throw{code:'unavailable',message:'offline'}}
if(d===null)delete T.store[p];else T.store[p]=JSON.parse(JSON.stringify(d));delete pending[p];persist();fire()};
const listen=(make,next,err)=>{let on=true;const l=()=>on&&!T.offline&&next(make(false));
if(T.cacheFirst)setTimeout(()=>on&&next(make(true)),5);
const first=()=>{if(!on)return;if(T.offline||T.never)return setTimeout(first,200);listeners.add(l);next(make(false))};setTimeout(first,T.listenDelay||T.delay);
T.kill=T.kill||[];T.kill.push(()=>{on=false;listeners.delete(l);err&&err({code:'revoked',message:'gone'})});
return()=>{on=false;listeners.delete(l)}};
const doc=p=>{seg(p,true);return{id:p.split('/').pop(),path:p,get:async()=>{await sleep(T.delay);if(T.offline)throw{code:'unavailable'};own(p);return snap(p)},set:d=>write(p,d),delete:()=>write(p,null),
update:async d=>{throw Error('unused')},onSnapshot:(n,e)=>listen(c=>snap(p,c),n,e),collection:x=>col(p+'/'+x)}};
const col=p=>{seg(p,false);const mk=q=>({path:p,doc:id=>doc(p+'/'+id),orderBy:(f,d)=>mk({...q,ord:f,dir:d}),limit:n=>{if(n>1000||n<1)throw{code:'invalid_argument'};return mk({...q,lim:n})},where:()=>mk(q),get:async()=>qsnap(q),onSnapshot:(n,e)=>listen(c=>qsnap(q,c),n,e)});return mk({path:p})};
const spaces={db:Object.freeze({doc,collection:col}),user:Object.freeze({id:async()=>'u_me',isOwner:async()=>true})};
const hot={_s:null,snapshot(f){hot._s=f},ready(f){let d;try{d=JSON.parse(localStorage.getItem('hot')||'null')}catch{}localStorage.removeItem('hot');f(d||undefined)}};
T.republish=stay=>{localStorage.setItem('hot',JSON.stringify(hot._s()));persist();stay||location.reload()};
window.claude={use:async n=>{await sleep(T.delay);return T.noDb&&n==='db'?null:spaces[n]||null},hot};
})();
