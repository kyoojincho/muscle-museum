/* ---------- where the log is kept: in this browser's own storage, an entry for each day and one for the settings ---------- */
const BOX='muscle-museum/';
const SAY={full:'The app’s storage is full, so your latest changes aren’t saved. Save a backup now, in Settings.',
retry:'This browser isn’t letting the app save, so what you add now is lost when you close it. In Safari’s settings, turn off Block All Cookies, then open the app again.'};
function link(s){if(state===s)return;state=s;$('#note').hidden=!SAY[s];$('#note').textContent=SAY[s]||'';update()}
function load(){ // reads all of it; an entry that can't be read is left where it is
server.prefs=null;server.days={};
for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),d=k.slice(BOX.length);if(!k.startsWith(BOX))continue;
try{const b=JSON.parse(localStorage.getItem(k));if(d==='prefs')server.prefs=b;else if(DATE.test(d)&&Array.isArray(b?.e))server.days[d]=b}catch{}}}
let barred=false;try{load()}catch{barred=true} // storage is turned off
ready.prefs=ready.days=true;state='ok';
db={doc:p=>{const k=BOX+p.split('/').pop(),safely=fn=>{try{fn()}catch(e){throw{code:e?.name==='QuotaExceededError'?'quota_exceeded':'blocked'}}};
return{set:async b=>safely(()=>localStorage.setItem(k,JSON.stringify(b))),delete:async()=>safely(()=>localStorage.removeItem(k))}}};
addEventListener('storage',e=>{if(!e.key||e.key.startsWith(BOX)){load();update()}}); // changed in another tab
function connect(){if(barred)link('retry');flush()}
