{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const icon=(d,a='')=>`<svg viewBox="0 0 24 24" aria-hidden="true"${a}><path d="${d}"/></svg>`;
const MINUS=icon('M5 12h14'),PLUS=icon('M5 12h14M12 5v14'),TICK=icon('M4 13l5 5L20 6'),CROSS=icon('M5 5l14 14M19 5L5 19');
/* close-ups: left, top, width and height within the drawings, front (f) and back (b), for the male and female figure */
const CROP=@@CROP@@;
const PARTS=['trap','chest','df','ds','dr','bi','tri','lat','low','obl','abs','abd','add','quad','ham','glute','calf','sol'];
const cap=s=>s[0].toUpperCase()+s.slice(1),n0=x=>Math.round(x).toLocaleString('en-US'),dec=x=>x.toLocaleString('en-US',{maximumFractionDigits:2}),gr=x=>x>0&&x<9.95?x.toFixed(1):n0(x);
const LB=453.592,lbs=x=>(x/LB).toFixed(x<45?2:1),muscle=x=>x<453.6?gr(x)+' g':lbs(x)+' lb',big=x=>x<453.6?gr(x)+'<small>g</small>':lbs(x)+'<small>lb</small>';
const plural=(n,w)=>`${n0(n)} ${w}${n===1?'':'s'}`,and=x=>x.length<3?x.join(' and '):x.slice(0,-1).join(', ')+' and '+x.at(-1);
/* days are local dates written 2026-01-31 */
const pad=n=>String(n).padStart(2,'0'),ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const at=s=>{const[y,m,d]=s.split('-');return new Date(y,m-1,d||1,12)};
const shift=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return ymd(d)};
const today=()=>ymd(new Date()),ago=s=>Math.round((at(today())-at(s))/864e5);
const day=(s,o={weekday:'short',month:'short',day:'numeric'})=>at(s).toLocaleDateString('en-US',o);
const near=s=>['Today','Yesterday'][ago(s)]||day(s);
const monday=s=>shift(s,-(at(s).getDay()+6)%7); // the Monday of that week

/* what is on the screen. sel null = follow today; top = the Monday the calendar starts on; v = numbers changed but not added yet, as text, by machine;
   open = a change to a logged exercise that is not saved yet {id,m,d,v}; km = distances in v and open are in km (the app before this one used miles);
   per, ref, by, bar = the Statistics tab: week, month or year, a day in it (null = now), what the chart shows, the bar picked */
const S={tab:'log',sel:null,top:null,grp:'all',km:1,v:{},open:null,more:false,per:'week',ref:null,by:'k',bar:null};
const cur=()=>S.sel||today();
const DATE=/^\d{4}-\d\d-\d\d$/,good=e=>typeof e?.id==='string'&&/^\w+$/.test(e.id)&&BY[e.m]?.f&&e.v?.length===BY[e.m].f.length&&e.v.every(Number.isFinite); // an exercise as it should be stored

/* ---------- saving: what is stored, plus a queue of changes not saved yet ---------- */
const KEY='gym-machine-log-queue';
let queue=[];try{queue=JSON.parse(localStorage.getItem(KEY))||[]}catch{}
let kept=true;const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(queue));kept=true}catch{kept=false}};
const server={prefs:null,days:{}},ready={};
let db=null,base='',state='',busy=false,again=0,wait=4000;
let prefs={},days={},last={},was={},sums={}; // last = the numbers last saved for each exercise; was = the same, up to the day on the screen
/* the last saves are also kept on the phone, so they are in the list the moment the app opens, before the log has loaded or without a connection */
const MEMO='gym-machine-log-last';
let memo=null;try{const m=JSON.parse(localStorage.getItem(MEMO));if(m&&typeof m==='object'&&!Array.isArray(m))memo=Object.fromEntries(Object.entries(m).filter(([id,l])=>DATE.test(l?.d)&&good({id:'x',m:id,v:l.v})))}catch{}
const sure=()=>!!(ready.days||state||memo); // false for the first moment on a new phone: the first number waits, so that a quick tap on Add can't save a default in place of a last save still loading
const keyOf=q=>q.d||'prefs';
function build(key,now,ops){ // one stored document with these changes applied
if(key==='prefs'){const p={lb:0,sex:'',exp:0,...now,hidden:{...now?.hidden}};
for(const q of ops)if(q.h){if(q.on)p.hidden[q.h]=1;else delete p.hidden[q.h]}else Object.assign(p,q.p);return p}
let e=[...now?.e||[]];
for(const q of ops){e=e.filter(x=>x.id!==q.id);if(q.e)e.push(q.e)}
return{date:key,e:e.sort((a,b)=>a.t-b.t)}}
function merge(){
const by={};for(const q of queue)(by[keyOf(q)]||=[]).push(q);
prefs=build('prefs',server.prefs,by.prefs||[]);prefs.lb=prefs.lb>0?+prefs.lb:0; // a copy for the screen; what is stored stays as it is
days={};for(const k of new Set([...Object.keys(server.days),...Object.keys(by)]))if(k!=='prefs'){const e=build(k,server.days[k],by[k]||[]).e.filter(good).map(metric);if(e.length&&DATE.test(k))days[k]=e}
last={};was={};sums={};const to=cur();
for(const k of Object.keys(days).sort()){sums[k]=tally(days[k],who());for(const e of days[k]){last[e.m]={d:k,t:e.t,v:e.v};if(k<=to)was[e.m]=last[e.m]}}
if(ready.days){const s=JSON.stringify(last);if(s!==JSON.stringify(memo))try{localStorage.setItem(MEMO,s)}catch{}memo=last}
else for(const id in memo){const a=memo[id],b=last[id];if(!b||b.d<a.d||b.d===a.d&&b.t<a.t)last[id]=was[id]=a}}
const who=()=>person(prefs);
/* treadmill distances were logged in miles at first; those entries have no km mark and are turned into km here, never in the account */
const metric=e=>e.m!=='treadmill'||e.km?e:{...e,v:[e.v[0],e.v[1],e.v[2]*MILE],km:1};
const subject=q=>q.d?q.d+q.id:q.h?'h '+q.h:'p'; // what a change is about
function change(q){ // one, or a list. A newer change to the same thing replaces one still waiting; settings add up
q=[].concat(q).map(q=>q.p?{p:Object.assign({},...queue.filter(x=>x.p).map(x=>x.p),q.p)}:q);
const now=new Set(q.map(subject));queue=queue.filter(x=>!now.has(subject(x))).concat(q);keep();update();flush()}
async function flush(){
if(busy||!db||!queue.length)return;
busy=true;clearTimeout(again);
try{while(queue.length){
const key=keyOf(queue[0]),ops=queue.filter(q=>keyOf(q)===key),ref=db.doc(key==='prefs'?base+'/prefs':base+'/log/days/'+key);
let now=key==='prefs'?server.prefs:server.days[key];
if(!ready[key==='prefs'?'prefs':'days']){const s=await ref.get();if(s.metadata?.fromCache)throw{code:'unavailable'};now=s.exists?s.data():null}
const body=build(key,now,ops);
await(body.e&&!body.e.length?ref.delete():ref.set(body));
if(key==='prefs')server.prefs=body;else if(body.e.length)server.days[key]=body;else delete server.days[key];
queue=queue.filter(q=>!ops.includes(q));keep()}
wait=4000;if(ready.prefs&&ready.days)link('ok')}
catch(e){const c=e?.code;
if(c==='invalid_argument'||c==='not_granted')link('local');
else{link(c==='quota_exceeded'?'full':'retry');again=setTimeout(flush,wait+Math.random()*2000);wait=Math.min(wait*2,60000)}}
busy=false}
@@STORE@@

/* ---------- drawing ---------- */
let body='m'; // which figure the pictures use
const crop=(c,css='')=>`<svg viewBox="${CROP[body][c]}" style="${css}" aria-hidden="true"><use href="#${body}${c[0]}"/></svg>`;
const lights=m=>Object.entries(m.on).map(([x,w])=>`--${x}:var(--${w===1?'hot':'warm'})`).join(';');
const fig=m=>m.pic.includes(' ')?crop(m.pic,lights(m)):crop('f '+m.pic,lights(m))+crop('b '+m.pic,lights(m));
const pic=m=>`<button class="pic" data-a="look" data-m="${m.id}" aria-label="${m.n}: see the muscles it works">${fig(m)}</button>`;
const hidden=()=>M.filter(m=>prefs.hidden[m.id]);
const names=m=>{const rest=Object.keys(m.mus).filter(x=>!m.main.includes(x)&&m.mus[x]>=.5);return`<b>${cap(m.main.map(x=>part(m,x)).join(', '))}</b>${rest.map(x=>', '+part(m,x)).join('')}`};
const paint=(el,h)=>{if(el.was===h)return;const a=document.activeElement,k=el.contains(a)&&(a.id?'#'+a.id:a.dataset?.a&&[...a.attributes].filter(x=>x.name.startsWith('data-')).map(x=>`[${x.name}="${x.value}"]`).join(''));
el.innerHTML=el.was=h;if(k)el.querySelector(k)?.focus({preventScroll:true})};
function set(m,v){ // the numbers of one exercise, in words
const u={min:x=>x+' min',inc:x=>x+'% incline',km:x=>dec(x)+' km',lvl:x=>'level '+x,eff:x=>'effort '+x,fl:x=>n0(x)+' floors',m:x=>n0(x)+' m',lb:x=>dec(x)+' lb',help:x=>dec(x)+' lb of help',plus:x=>x?`+${x} lb`:'body weight'};
return m.calc?m.f.map((f,i)=>u[f](v[i])).join(', '):`${u[m.f[0]](v[0])}, ${v[1]} × ${v[2]}${m.f[2]==='side'?' per side':''}`}
const row=m=>`<div class="in${m.f.length<3?' two':''}">${m.f.map((x,i)=>{const[l,,,,,u]=FIELD[x],st=!i||m.f.length<3,at=`data-m="${m.id}" data-i="${i}"`;
return`<div class="box${st?' st':''}"><button class="num" data-a="dial" ${at} aria-haspopup="dialog"><b></b><span>${u}</span></button>${st?`<button data-a="step" ${at} data-n="-1" aria-label="Less: ${l}, ${m.n}">${MINUS}</button><button data-a="step" ${at} data-n="1" aria-label="More: ${l}, ${m.n}">${PLUS}</button>`:''}</div>`}).join('')}<button class="add" data-a="add" data-m="${m.id}" aria-label="Add ${m.n}">Add</button></div>`;
function build0(){ // drawn once; draw() only fills in what changes
$('#nav').innerHTML=`<button class="past" id="past" data-a="now" hidden></button>`+[['all','','All'],...GROUP].map(([g,,s])=>`<button data-a="grp" data-g="${g}">${s}</button>`).join('');
$('#list').innerHTML=GROUP.map(([g,n])=>`<section data-g="${g}"><h2>${n}</h2><ul>${M.filter(m=>m.g===g).map(m=>`<li class="m" id="m-${m.id}">${pic(m)}<div><div class="name"><h3>${m.n}</h3><button class="hide" data-a="hide" data-m="${m.id}" aria-label="Hide ${m.n}">Hide</button></div><p class="mu">${names(m)}</p><p class="out"></p><p class="last"></p></div>${row(m)}</li>`).join('')}</ul></section>`).join('')+`<p class="gone" hidden>Every exercise here is hidden. <button data-a="pick" data-k="hid">See hidden exercises</button></p>`;}
const swatch=(name,k)=>{const[n,c]=(name==='skin'?THEMES:SECOND)[k]||['Your own',skin(prefs)[name==='skin'?'tint':'tint2']];
return`<div><input type="radio" name="${name}" id="${name}-${k}" value="${k}"><label for="${name}-${k}"><i style="--c:${c||'conic-gradient(#ff5a30,#ffc224,#45c964,#22c1b1,#4c9dff,#a585ff,#ff74ac,#ff5a30)'};--k:${c&&contrast(c,'#ffffff')<3?'#14110f':'#fff'}">${TICK}</i>${n}</label></div>`};

function update(){const a=S.tab==='log'&&anchor();a?steady(a,draw):draw()}
/* while the list is being used, what is under the thumb stays where it is even if something is added above it */
const anchor=()=>document.activeElement?.closest?.('.m')||($('#list').getBoundingClientRect().top<70?$$('.m').find(x=>x.offsetParent&&x.getBoundingClientRect().bottom>70):null);
function steady(el,fn){const y=el.getBoundingClientRect().top;fn();if(el.isConnected&&el.offsetParent)scrollBy(0,el.getBoundingClientRect().top-y)} // Safari does not hold the scroll place itself
function draw(){
merge();dress();
const b=prefs.sex==='f'?'f':'m';if(b!==body){body=b;for(const x of $$('.pic'))x.innerHTML=fig(BY[x.dataset.m])}
for(const t of['log','tot','set'])$('#t-'+t).hidden=S.tab!==t;
for(const x of $$('.tabs button'))x.dataset.t===S.tab?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current');
({log:drawLog,tot:drawStats,set:drawSettings})[S.tab]();if($('#p-hid').open)drawHidden();
if(D)follow();else if(S.open)resume()}
const NONE={k:0,g:0,sets:0,by:{},heat:{},area:{},vol:{}};
function chart(el,t){ // the two figures in the coloured band
if(el.body!==body){el.body=body;el.innerHTML=crop('f all')+crop('b all')}
for(const x of PARTS)el.style.setProperty('--'+x,t.heat[x]?`color-mix(in oklab,var(--pin) ${Math.round(40+60*t.heat[x])}%,var(--mus))`:'');
const lit=Object.keys(t.area).sort((a,b)=>t.area[b]-t.area[a]).map(x=>MUSCLE[x][0]);
el.setAttribute('aria-label',lit.length?'Muscles worked: '+lit.join(', '):'Body map. No muscles worked yet.')}

function drawLog(){
const d=cur(),t=sums[d]||NONE,T=today(),known=!!state||!!queue.length;
$('#day').textContent=near(d);$('#date').textContent=ago(d)>1?`${ago(d)} days ago`:day(d);
$('#next').disabled=d>=T;
$('#cal').textContent=known?n0(t.k):'–';$('#mus').innerHTML=known?big(t.g):'–';
chart($('#t-log .map'),t);
/* two weeks, Monday to Sunday: last week and this one. They move only when the day shown is outside them */
S.top||=shift(monday(T),-7);if(d<S.top)S.top=monday(d);if(d>shift(S.top,13))S.top=shift(monday(d),-7);
paint($('#week'),Array.from({length:14},(_,i)=>shift(S.top,i)).map(k=>`<button class="day${sums[k]?' lit':''}" data-a="day" data-d="${k}" aria-pressed="${k===d}"${k===T?' aria-current="date"':''}${k>T?' disabled':''} aria-label="${day(k,{weekday:'long',month:'long',day:'numeric'})}${k>T?'':`, ${n0(sums[k]?.k||0)} calories`}">${at(k).getDate()}</button>`).join(''));
$('#ask').hidden=!!prefs.lb||!(ready.prefs||state==='local')||$('#home')?.hidden===false; // one notice at a time
/* the day's plates */
{const list=days[d]||[],fold=list.length>1&&!S.more,when=['today','yesterday'][ago(d)]||'on '+day(d);
paint($('#log'),list.length?`<div class="row"><h2>Logged ${when}</h2>${list.length>1?`<button data-a="more" aria-expanded="${!fold}">${fold?`Show all ${list.length}`:'Show less'}</button>`:''}</div><ol class="stack">${[...list].reverse().slice(0,fold?1:99).map(e=>{const m=BY[e.m],r=t.by[e.id];return`<li><button class="plate" data-a="edit" data-id="${e.id}" aria-haspopup="dialog" aria-label="${m.n}, ${set(m,e.v)}, ${n0(r.k)} calories, ${gr(r.g)} grams of muscle. Change"><span class="n">${m.n}<span class="s">${set(m,e.v)}</span></span><span class="v"><b>${n0(r.k)}</b>cal</span><span class="v"><b>${gr(r.g)}</b>g muscle</span></button></li>`}).join('')}${fold?`<li class="edges" data-a="more" aria-hidden="true">${'<i></i>'.repeat(Math.min(list.length-1,6))}</li>`:''}</ol>`
:known?`<p class="none">Nothing logged ${when}. Set your numbers below and tap Add.</p>`:'');
if(fresh){$(`.plate[data-id="${fresh}"]`)?.classList.add('new');fresh=''}}
/* the machine list */
$('#past').hidden=d===T;$('#past').textContent=near(d)+' ✕';$('#past').setAttribute('aria-label',`Adding to ${near(d)}. Go back to today`);
for(const m of M){const li=$('#m-'+m.id);li.hidden=!!prefs.hidden[m.id];if(!li.hidden)fill(m)}
let any=false;for(const s of $$('#list section')){s.hidden=S.grp!=='all'&&s.dataset.g!==S.grp||!s.querySelector('.m:not([hidden])');any||=!s.hidden}
$('#list .gone').hidden=any;
for(const b of $$('#nav [data-g]'))b.setAttribute('aria-pressed',b.dataset.g===S.grp)}
let fresh='';

/* ---------- the numbers of one exercise, in the list ---------- */
const typed=x=>String(x===''?x:+x.toFixed(2)); // a number as text, the way S.v and the sheet keep it
const before=id=>was[id]||last[id]; // the last save up to the day on the screen, or else the latest one
const usual=id=>(before(id)?.v||BY[id].f.map((f,i)=>i||sure()?FIELD[f][4]:'')).map(typed); // the last save, or the default
const nums=id=>{const u=usual(id);return S.v[id]?.map((x,i)=>x===''?u[i]:x)||u}; // what the row shows; '' = no number yet
const when=s=>ago(s)>300?day(s,{month:'short',day:'numeric',year:'numeric'}):['today','yesterday'][ago(s)]||day(s);
const brief=(m,v)=>set(m,v).replace(/ incline| of help| per side/,''); // the row says these words already
function judge(m,text,old,d=cur()){ // old = the logged exercise being changed, counted as of when it was done
const r=read(m,text);if(!r.ok)return r;
const me=old?.p?person(old.p):who(),vol={};
if(old){for(const e of days[d]||[])if(e.t<old.t)work(BY[e.m],e.v,person(e.p||prefs),vol)}else Object.assign(vol,sums[d]?.vol);
const one=work(m,r.v,me).g,w=work(m,r.v,me,vol);
return{...r,...w,less:w.g<one*.85,go:!w.bad}}
const adds=r=>r.go?`<b>${n0(r.k)}</b> cal, <b>${gr(r.g)}</b> g muscle`:'';
function fill(m){
const li=$('#m-'+m.id),mine=S.v[m.id],text=nums(m.id),d=cur(),r=judge(m,text),done=mine?[]:(days[d]||[]).filter(e=>e.m===m.id);
li.querySelectorAll('.num').forEach((b,i)=>{const t=text[i];if(b.was===t)return;b.was=t;b.firstChild.textContent=t||'–';b.classList.toggle('none',!t);b.classList.toggle('long',t.length>3);b.setAttribute('aria-label',`${FIELD[m.f[i]][0]}, ${m.n}: ${t||'not set'}`)});
li.querySelector('.add').classList.toggle('ready',!!r.go);
let h=adds(r);
if(done.length){const by=sums[d].by,sum=f=>done.reduce((a,e)=>a+f(e),0),n=sum(e=>m.calc?e.v[0]:e.v[1]);
h=`${TICK}${near(d)}: ${m.calc?dec(n)+' min':plural(n,'set')}, <b>${n0(sum(e=>by[e.id].k))}</b> cal, <b>${gr(sum(e=>by[e.id].g))}</b> g muscle`}
paint(li.querySelector('.out'),h);
const l=before(m.id);paint(li.querySelector('.last'),!l?'':'Last save: '+(mine&&text.join()!==l.v.map(typed).join()?brief(m,l.v):when(l.d)))}
function park(m,v){if(v.join()===usual(m.id).join())delete S.v[m.id];else S.v[m.id]=v;stash()} // changed, not added yet
function step(b){const m=BY[b.dataset.m],i=+b.dataset.i,k=m.f[i],[,by,lo,hi]=FIELD[k],v=[...nums(m.id)],n=num(v[i]);
v[i]=typed(Number.isNaN(n)?WHEEL[k][1]:Math.min(hi,Math.max(lo<.1?0:lo,n+by*b.dataset.n)));park(m,v);steady($('#m-'+m.id),()=>fill(m))}
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let tapped=['',-1e3];
function put(m,v,text){ // adds an exercise to the day on the screen
const d=cur(),it={id:newId(),m:m.id,v,t:Date.now(),...m.id==='treadmill'&&{km:1},...prefs.lb&&{p:who()}};
tapped=[m.id,performance.now()];delete S.v[m.id];fresh=it.id;stash();
steady($('#m-'+m.id),()=>change({d,id:it.id,e:it}));
say(`${m.n} added. ${near(d)}: ${n0(sums[d].k)}\u00a0cal, ${muscle(sums[d].g).replace(' ','\u00a0')}\u00a0muscle.`,()=>{ // the numbers go back in the row, unless they were changed again since
S.v[m.id]||=text;change({d,id:it.id});if(S.v[m.id].join()===usual(m.id).join()){delete S.v[m.id];update()}stash()})}

/* ---------- the wheels: a sheet with one for each number ----------
   D = what the sheet is for: m the exercise, or YOU for body weight; id the logged exercise being changed, on day d;
   v the numbers as text; i the one last tapped or changed; hit = one of them was changed; keys = typing them instead */
const LINE=44,YOU={id:'you',n:'Body weight',f:['body']}; // LINE = the height of one number, as in the styles
let D=null,shutAt=-1e3;
const being=()=>(days[D.d]||[]).find(e=>e.id===D.id);
const fits=(k,x)=>{const n=num(x);return n>=FIELD[k][2]&&n<=FIELD[k][3]};
const begin=()=>(D.m===YOU?[prefs.lb?typed(prefs.lb):'']:D.id?being().v.map(typed):nums(D.m.id)).map((x,i)=>fits(D.m.f[i],x)?x:typed(WHEEL[D.m.f[i]][1]));
function wheelOf(k,...more){ // the numbers on a wheel, with any in between that are in use, such as 47.5 lb
const[a,,...s]=WHEEL[k],r=[a];for(let i=0;i<s.length;i+=2)while(r.at(-1)<s[i+1])r.push(+(r.at(-1)+s[i]).toFixed(2));
return[...new Set(r.concat(more.filter(x=>fits(k,x)).map(num)))].sort((x,y)=>x-y)}
const shows=(k,x)=>x.toLocaleString('en-US',{minimumFractionDigits:WHEEL[k][2]%1?1:0,maximumFractionDigits:2});
function dial(m,i=0,{id,d=cur(),v}={}){ // opens it, on number i
if($('dialog[open]'))return;
D={m,id,d,i:i||0,hit:!!v};const from=begin();D.v=v?v.map((x,i)=>fits(m.f[i],x)?typed(num(x)):from[i]):from;
const to=d===today()?'':' to '+when(d);
$('#dial').className=m===YOU?'you':'';
$('#dial').innerHTML=`<div class="head"><h2 id="d-name" tabindex="-1">${m.n}</h2><button class="x" data-a="shut" aria-label="Close">${CROSS}</button></div>
<form novalidate><p class="sub"></p>
<div id="face" style="--n:${m.f.length}"></div><p class="out"></p><p class="say" role="status"></p>
<div class="foot"><button class="cta">${id||m===YOU?'Save':'Add'+to}</button><div><button type="button" data-a="keys"></button>${id?'<button type="button" data-a="del">Delete</button>':''}</div></div></form>`;
$('#dial').showModal();$('#dial').scrollTop=0;if(i===null)$('#d-name').focus();face(i)}
function face(i){ // draws the wheels, or the boxes to type in; i = the one to go to
const{m,v,keys}=D,el=$('#face');el.className=keys?'boxes':'wheels';$('#dial').classList.toggle('typing',!!keys);$('#dial [data-a=keys]').textContent=keys?'Back to the wheels':'Type it instead';
if(keys){el.innerHTML=m.f.map(k=>`<label><input inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="${FIELD[k][0]}"><span aria-hidden="true">${FIELD[k][5]}</span></label>`).join('');
[...el.querySelectorAll('input')].forEach((x,j)=>{x.value=v[j];x.addEventListener('input',()=>moved(j,x.value));if(j===i){x.focus();x.select()}})}
else{const from=(D.id?being().v:m===YOU?[prefs.lb]:before(m.id)?.v||[]).map(typed);
el.innerHTML=m.f.map((k,j)=>{const list=wheelOf(k,v[j],from[j]);
return`<div><span aria-hidden="true">${FIELD[k][5]}</span><div class="wheel" role="slider" tabindex="0" aria-orientation="vertical" aria-label="${FIELD[k][0]}" aria-valuemin="${list[0]}" aria-valuemax="${list.at(-1)}">${list.map(x=>{const t=shows(k,x);return`<b${t.length>5?' class="l"':''}>${t}</b>`}).join('')}</div></div>`}).join('');
[...el.querySelectorAll('.wheel')].forEach((w,j)=>{const k=m.f[j];w.list=wheelOf(k,v[j],from[j]);
const mark=at=>{w.children[w.at]?.classList.remove('on');w.at=at;w.children[at].classList.add('on');w.setAttribute('aria-valuenow',w.list[at]);w.setAttribute('aria-valuetext',shows(k,w.list[at]))};
const seen=()=>{if(!w.clientHeight)return;const at=Math.min(w.list.length-1,Math.max(0,Math.round(w.scrollTop/LINE)));if(at===w.at)return;mark(at);moved(j,typed(w.list[at]))};
w.go=(at,slow)=>{at=Math.min(w.list.length-1,Math.max(0,at));w.scrollTo({top:at*LINE,behavior:slow&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});if(!slow)seen()};
mark(w.list.indexOf(num(v[j])));w.go(w.at);w.addEventListener('scroll',seen,{passive:true});
w.addEventListener('click',e=>{const at=[...w.children].indexOf(e.target);if(at>=0)w.go(at,true)}); // a tap on a number brings it to the middle
w.addEventListener('keydown',e=>{const n={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:5,PageDown:-5,Home:-1e5,End:1e5}[e.key];
if(n){e.preventDefault();w.go(w.at+n)}else if(e.key==='Enter'){e.preventDefault();commit()}
else if(/^[\d.,]$/.test(e.key)&&!e.metaKey&&!e.ctrlKey){e.preventDefault();D.keys=true;face(j);const x=$('#face').querySelectorAll('input')[j];x.value=e.key;moved(j,x.value)}}); // number keys on a keyboard start typing
if(j===i)w.focus({preventScroll:true})})}
reckon()}
function moved(i,x){ // number i was changed
D.v[i]=x;D.i=i;D.hit=true;
if(D.id){S.open={id:D.id,m:D.m.id,d:D.d,v:[...D.v],typed:true};stash()}else if(D.m!==YOU)park(D.m,[...D.v]);
reckon()}
function reckon(){ // says what the numbers come to
const l=!D.id&&D.m!==YOU&&before(D.m.id);
$('#dial .sub').textContent=D.m===YOU?'Used for your calories and muscle estimate.':D.id?`Logged ${when(D.d)}: ${set(D.m,being().v)}`:l?`Last save: ${set(D.m,l.v)}, ${when(l.d)}`:'Scroll to your numbers, then tap Add.';
const you=D.m===YOU,r=you?read(YOU,D.v):judge(D.m,D.v,D.id&&being(),D.d),s=$('#dial .say'),o=$('#dial .out');if(you)r.go=r.ok;
o.innerHTML=you?'':adds(r);$('#dial .cta').classList.toggle('ready',!!r.go);s.classList.toggle('bad',!r.go);
s.textContent=r.odd.length?you?'Put in your weight in pounds, between 50 and 900.':`Check the ${and(r.odd)}.`:r.miss.length?`Put in the ${and(r.miss)}.`:r.bad||[r.say,r.less&&`These muscles already got work ${D.d===today()?'today':'that day'}, so more adds less`].filter(Boolean).join('. ');
return r}
function follow(){ // the log changed while the sheet is open
if(D.id&&!being())return shut();
const v=begin();if(!D.hit&&v.join()!==D.v.join()){D.v=v;const a=[...$('#face').querySelectorAll('input,.wheel')].indexOf(document.activeElement);face(a<0?null:a)}else reckon()}
function resume(){ // a change that was not saved when the phone closed the app
const{id,m,d,v}=S.open;if($('dialog[open]')||S.tab!=='log'||!ready.days&&!days[d])return;
if(!(days[d]||[]).some(e=>e.id===id&&e.m===m)){S.open=null;return stash()}
dial(BY[m],null,{id,d,v})}
function shut(){const d=$('dialog[open]');if(!d)return;shutAt=performance.now();d.close();if(d.id==='dial')closed()}
function closed(){ // the numbers stay in the row; a change to a logged exercise is dropped
if(!D||$('#dial').open)return;const{m,id}=D;D=null;
if(id)S.open=null;else if(S.v[m.id])park(m,S.v[m.id].map((x,i)=>fits(m.f[i],x)?typed(num(x)):usual(m.id)[i]));
stash();update()}
$('#dial').addEventListener('close',closed); // closed with Esc
function commit(){
const r=reckon(),{m,id,d,v}=D;
if(!r.go){if(D.keys)$('#face').querySelectorAll('input')[Math.max(0,m.f.findIndex((k,i)=>!fits(k,v[i])))].focus();return}
const old=id&&being(),text=r.v.map(typed);if(!id)delete S.v[m.id];shut();
if(m===YOU){if(r.v[0]!==prefs.lb){change({p:{lb:r.v[0]}});say(`Saved. Calories now use ${text[0]} lb.`)}}
else if(!id)put(m,r.v,text);
else if(old.v.map(typed).join()!==text.join()){change({d,id,e:{...old,v:r.v}});say(`${m.n} changed.`,()=>change({d,id,e:old}))}}
/* numbers not added yet stay on the phone for up to an hour, since iPhones often close a web app that is in the background */
const DRAFT='gym-machine-log-draft';
function stash(){try{if(S.open?.typed||Object.keys(S.v).length)localStorage.setItem(DRAFT,JSON.stringify({at:Date.now(),on:today(),km:1,sel:S.sel,grp:S.grp,v:S.v,open:S.open?.typed?S.open:null}));else localStorage.removeItem(DRAFT)}catch{}}
function draft(){try{const{at,on,...d}=JSON.parse(localStorage.getItem(DRAFT));return on===today()&&Date.now()-at<36e5?d:{}}catch{return{}}}

/* ---------- statistics ---------- */
function span(per,s){const d=at(s),y=d.getFullYear();
if(per==='week'){const from=monday(s);return{from,to:shift(from,6),keys:[0,1,2,3,4,5,6].map(i=>shift(from,i))}}
if(per==='month'){const p=s.slice(0,8),n=new Date(y,d.getMonth()+1,0).getDate();return{from:p+'01',to:p+n,keys:Array.from({length:n},(_,i)=>p+pad(i+1))}}
return{from:y+'-01-01',to:y+'-12-31',keys:Array.from({length:12},(_,i)=>`${y}-${pad(i+1)}`)}}
function total(from,to){
const r={k:0,g:0,sets:0,days:0,m:{},area:{},heat:{}};
for(const d in sums)if(d>=from&&d<=to){const s=sums[d];r.k+=s.k;r.g+=s.g;r.sets+=s.sets;r.days++;
for(const x in s.area)r.area[x]=(r.area[x]||0)+s.area[x];
for(const x in s.heat)r.heat[x]=(r.heat[x]||0)+s.heat[x];
for(const e of days[d]){const o=r.m[e.m]||={id:e.m,times:0,n:0,sets:0,far:0,k:0,g:0},w=s.by[e.id],v=f=>e.v[BY[e.m].f.indexOf(f)]||0;
o.times++;o.n+=v('min')+v('sets')*(v('reps')+v('side'));o.sets+=v('sets');o.far+=v('km')+v('m')+v('fl');o.k+=w.k;o.g+=w.g}} // n = minutes or reps, far = how far, in the machine's own unit
const top=Math.max(...Object.values(r.heat),0);for(const x in r.heat)r.heat[x]=.2+.8*r.heat[x]/top; // the most worked part shines brightest
return r}
const month=(s,o={month:'long'})=>at(s).toLocaleDateString('en-US',o);
const range=(a,b)=>{const o={month:'short',day:'numeric'};return`${day(a,o)} to ${a.slice(0,7)===b.slice(0,7)?at(b).getDate():day(b,o)}`};
function ticks(top,whole){ // round numbers up the side of the chart
if(!(top>0))return[0];
const raw=top/3,p=10**Math.floor(Math.log10(raw)),by=[1,2,2.5,5,10].map(x=>x*p).find(x=>x>=raw*.999&&(!whole||x>=1&&x%1===0))||1;
return Array.from({length:Math.ceil(top/by-1e-6)+1},(_,i)=>+(i*by).toPrecision(6))}
const km=x=>x.toLocaleString('en-US',{maximumFractionDigits:x<10?2:x<1000?1:0})+' km';
const far=(m,x)=>m.f.includes('km')?km(x):m.f.includes('m')?x<1e4?n0(x)+' m':km(x/1000):m.f.includes('fl')?plural(x,'floor'):'';
let shown={}; // the chart on the screen: its bars, and how to say a value
function drawStats(){
const T=today(),s=span(S.per,S.ref||T),r=total(s.from,s.to),now=s.to>=T,old=Object.keys(sums).sort()[0]||T,w=S.per;
const lastWeek=w==='week'&&s.to===shift(span('week',T).from,-1);
$('#per').textContent=w==='year'?s.from.slice(0,4):w==='month'?month(s.from):now?'This week':lastWeek?'Last week':range(s.from,s.to);
$('#span').textContent=w==='month'?s.from.slice(0,4):w==='week'&&(now||lastWeek)?range(s.from,s.to):'';
$('#older').disabled=s.from<=old;$('#newer').disabled=now;
$('#older').setAttribute('aria-label',`The ${w} before`);$('#newer').setAttribute('aria-label',`The ${w} after`);
for(const b of $$('#pers button'))b.setAttribute('aria-pressed',b.dataset.p===w);
const known=!!state||!!queue.length;
$('#tk').textContent=known?n0(r.k):'–';$('#tg').innerHTML=known?big(r.g):'–';$('#ts').textContent=known?n0(r.sets):'–';
chart($('#t-tot .map'),r);
const b=span(w,shift(s.from,-1)),p=total(b.from,b.to),pn=w==='year'?b.from.slice(0,4):w==='month'?month(b.from):now?'Last week':'The week before';
$('#was').textContent=[r.days&&`Trained on ${plural(r.days,'day')}.`,p.days&&`${pn}: ${n0(p.k)} cal, ${muscle(p.g)} muscle, ${plural(p.sets,'set')}.`].filter(Boolean).join(' ');$('#was').hidden=!r.days&&!p.days;
if(!r.days)return paint($('#tot'),known?`<div class="blank"><h2>Nothing logged ${w==='week'?now?'this week':'that week':'in '+$('#per').textContent}</h2><p>What you add on the Log tab is counted here: sets and reps for each machine, minutes and distance for cardio.</p><button class="cta" data-a="tab" data-t="log">Go to the log</button></div>`:'');
const heavy=r.g>=453.6,wt=x=>heavy?(x/LB).toFixed(2)+' lb':gr(x)+' g'; // one unit for the whole page
/* the bars */
const key=k=>w==='year'?total(k+'-01',k+'-31'):sums[k],v=s.keys.map(k=>key(k)?.[S.by]||0),top=Math.max(...v),q=S.by==='g'&&heavy?LB:1,tk=ticks(top/q,S.by==='sets'),max=tk.at(-1)||1;
const say={k:x=>n0(x)+' cal',g:x=>wt(x)+' muscle',sets:x=>plural(x,'set')}[S.by],full=k=>w==='year'?month(k):day(k);
shown={keys:s.keys,v,say,full,best:s.keys[v.indexOf(top)],top};
if(!s.keys.includes(S.bar))S.bar=null;
const lab=(k,i)=>w==='year'?i%2?'':month(k,{month:'short'}):w==='week'?day(k,{weekday:'short'}):i%7?'':i+1;
const bars=s.keys.map((k,i)=>`<button class="b" data-a="bar" data-k="${k}" aria-pressed="${k===S.bar}" aria-label="${full(k)}: ${v[i]?say(v[i]):'nothing'}"${k>T.slice(0,k.length)?' disabled':''}>${v[i]?`<i style="height:${v[i]/q/max*100}%"></i>`:''}<span>${lab(k,i)}</span></button>`).join('');
/* the tables */
const did=o=>{const m=BY[o.id],a=m.calc?far(m,o.far):plural(o.sets,'set')+(m.f.includes('side')?' per side':''),b=o.times===1?'once':o.times+' times';return a?`<b>${a}</b><span>, ${b}</span>`:cap(b)};
const list=Object.values(r.m).sort((a,b)=>b.n-a.n||b.k-a.k),table=(title,rows,unit)=>!rows.length?'':`<section><h2>${title}</h2><table><thead><tr><th scope="col">Exercise</th><th scope="col">${unit}</th><th scope="col">Cal</th><th scope="col">Muscle</th></tr></thead><tbody>${rows.map(o=>`<tr><th scope="row">${BY[o.id].n}<small>${did(o)}</small></th><td>${dec(o.n)}</td><td>${n0(o.k)}</td><td>${wt(o.g)}</td></tr>`).join('')}</tbody>${rows.length>1?`<tfoot><tr><th scope="row">Total</th>${['n','k','g'].map(x=>{const t=rows.reduce((a,o)=>a+o[x],0);return`<td>${x==='g'?wt(t):x==='k'?n0(t):dec(t)}</td>`}).join('')}</tr></tfoot>`:''}</table></section>`;
const area=Object.entries(r.area).filter(([,g])=>g>=(heavy?2.3:.05)).sort((a,b)=>b[1]-a[1]);
paint($('#tot'),`<section><h2>${w==='year'?'Month by month':'Day by day'}</h2>
<div class="seg" role="group" aria-label="The chart shows" style="margin-top:10px">${[['k','Calories'],['g','Muscle'],['sets','Sets']].map(([k,n])=>`<button data-a="by" data-by="${k}" aria-pressed="${k===S.by}">${n}</button>`).join('')}</div>
<div class="pick" id="pick"></div>
<div class="plot">${tk.map(x=>`<div class="tick" style="bottom:${x/max*100}%"><span>${dec(x)}${x&&x===tk.at(-1)&&S.by==='g'?heavy?' lb':' g':''}</span></div>`).join('')}<div class="bars" style="--n:${s.keys.length}">${bars}</div></div></section>
${table('Weight machines',list.filter(o=>!BY[o.id].calc),'Reps')}${table('Cardio',list.filter(o=>BY[o.id].calc),'Min')}
${area.length?`<section><h2>Muscle gained by area</h2><ul class="area">${area.map(([x,g])=>`<li><span>${cap(MUSCLE[x][0])}</span><i style="width:${g/area[0][1]*100}%"></i><b>${wt(g)}</b></li>`).join('')}</ul></section>`:''}`);
choose(S.bar)}
function choose(k){ // one bar picked: say what it stands for
S.bar=k;const{keys,v,say,full,best,top}=shown,i=keys.indexOf(k),p=$('#pick');if(!p)return;
$('.bars').classList.toggle('picked',i>=0);
for(const b of $$('.b'))b.setAttribute('aria-pressed',b.dataset.k===k);
p.innerHTML=i>=0?`<p role="status">${full(k)}: <b>${v[i]?say(v[i]):'nothing logged'}</b></p><button data-a="visit">Open ${S.per==='year'?'month':'day'}</button>`
:top?`<p>Most in a ${S.per==='year'?'month':'day'}: <b>${say(top)}</b>, ${full(best)}</p>`:`<p>No ${{k:'calories',g:'muscle',sets:'sets'}[S.by]} logged here.</p>`}

/* ---------- hidden exercises ---------- */
let shownNow=''; // the one just put back, while the sheet is open
function drawHidden(){const h=hidden();
$('#hidsay').textContent=shownNow?`${shownNow} is back in your log. ${h.length} still hidden.`:h.length?'Tap Show to put one back in your log.':'None right now. When you tap Hide on an exercise in the log, it moves here.';
paint($('#hid'),h.map(m=>`<li><span class="pic" data-m="${m.id}">${fig(m)}</span><div><h3>${m.n}</h3><p class="mu">${names(m)}</p></div><button class="show" data-a="show" data-m="${m.id}" aria-label="Show ${m.n}">Show</button></li>`).join(''));
$('#all').hidden=h.length<2}
$('#p-hid').addEventListener('close',()=>shownNow='');

/* ---------- settings ---------- */
const skin=p=>({theme:p.theme==='own'||THEMES[p.theme]?p.theme:START,mode:p.mode==='light'||p.mode==='dark'?p.mode:'',tint:HEX.test(p.tint)?p.tint:'',
second:p.second==='own'||SECOND[p.second]?p.second:'',tint2:HEX.test(p.tint2)?p.tint2:'',logo:LOGO[p.logo]?p.logo:''}); // second or logo '' = not chosen: what suits the main colour
const chosen=p=>({...skin(p),theme:p.theme==='own'||THEMES[p.theme]?p.theme:''}); // for a backup: a main colour that was never picked stays open, and the one the app starts with stays if it was picked
let noted=''; // the colours as last written on this phone, for the first paint next time
function dress(){ // colours follow the account once it has loaded; until then, what this phone used last
if(!ready.prefs&&state!=='local'&&!prefs.theme&&prefs.mode===undefined)return;
const w=skin(prefs),s=JSON.stringify(w);if(s!==JSON.stringify(skin(worn)))wear(w);
if(s!==noted)try{localStorage.setItem(LOOK,noted=s)}catch{}}
/* the settings that are a short list: title, what to pick from, why it is asked */
const LISTS={mode:['Background',[['','Match phone'],['light','Light'],['dark','Dark']]],
sex:['Sex',[['m','Male'],['f','Female'],['','Rather not say']],'Changes the muscle estimate and the body drawings.'],
exp:['Years lifting',[['0','Under 1 year'],['1','1 to 3 years'],['2','Over 3 years']],'Muscle comes faster in the first years, so this changes the estimate.']};
const picked=k=>k==='mode'?skin(prefs).mode:String(person(prefs)[k]);
function drawSettings(){const w=skin(prefs),mark=(n,v)=>{for(const x of $$(`[name=${n}]`))x.checked=x.value===String(v)},best=suits(mainOf(w)),rest=Object.keys(SECOND).filter(k=>!best.includes(k)).concat('own'),two=w.second||best[0];
/* what each row shows */
const tile=(c,inner='')=>`<i style="--c:${c}">${inner}</i>`,row=(k,h)=>paint($('#v-'+k),h);
row('skin',tile(mainOf(w))+(THEMES[w.theme]?.[0]||'Your own'));row('second',tile(secondOf(w)||SECOND[best[0]][1])+(SECOND[two]?.[0]||'Your own'));
row('logo',tile('',$('footer .logo').outerHTML)+{white:'White',black:'Black',second:'Secondary'}[logoOf(w)]);
for(const k in LISTS)row(k,k==='sex'&&!picked(k)?'Not set':LISTS[k][1].find(o=>o[0]===picked(k))[1]);
row('lb',prefs.lb?typed(prefs.lb)+' lb':'Not set');row('hid',hidden().length||'None');
/*[web]*/{const d=stored(SAVED);row('save',DATE.test(d)?near(d):'Never')}
/*[/]*//* the sheets for the colours */
chart($('#try .map'),{heat:{chest:1,ds:.8,bi:.6,quad:1,abs:.4,lat:1,tri:.6,glute:.8,ham:.5},area:{}});
paint($('#skins'),Object.keys(THEMES).concat('own').map(k=>swatch('skin',k)).join(''));
$('#goes').textContent=`Goes well with ${w.theme==='own'?'your colour':THEMES[w.theme][0].toLowerCase()}`;
paint($('#best'),best.map(k=>swatch('second',k)).join(''));paint($('#rest'),rest.map(k=>swatch('second',k)).join(''));
$('#auto').textContent=w.second?'It stays the same when you change the main colour.':'Until you pick one, it follows the main colour.';
mark('skin',w.theme);mark('second',two);mark('logo',logoOf(w));
$('#own').hidden=w.theme!=='own';$('#own2').hidden=w.second!=='own';if(w.tint)$('#tint').value=w.tint;if(w.tint2)$('#tint2').value=w.tint2}
let soon=0;
for(const[id,to]of[['#tint',tint=>({theme:'own',tint})],['#tint2',tint2=>({second:'own',tint2})]])$(id).addEventListener('input',e=>{const p=to(e.target.value);clearTimeout(soon);wear({...skin(worn),...p});soon=setTimeout(()=>change({p}),350)});
$('#skins').addEventListener('change',e=>{const x=e.target;if(x.value!=='own')return change({p:{theme:x.value}});
const w=skin(prefs);change({p:{theme:'own',tint:w.tint||THEMES[w.theme][1]}});try{$('#tint').showPicker()}catch{}});
document.addEventListener('click',e=>{const x=e.target;if(x.name==='logo')return change({p:{logo:x.value}});if(x.name!=='second')return; // a tap on the one already marked counts as choosing it
if(x.value!=='own')return change({p:{second:x.value}});
const w=skin(prefs);change({p:{second:'own',tint2:w.tint2||secondOf(w)||SECOND[suits(mainOf(w))[0]][1]}});try{$('#tint2').showPicker()}catch{}});

/* ---------- backup: the log and settings as text, to keep in a file or take to another copy of the app ---------- */
const APP='Muscle Museum',SAVED='gym-machine-log-saved',stored=k=>{try{return localStorage.getItem(k)}catch{return null}}; // SAVED = the day of the last backup file
const pack=()=>JSON.stringify({app:APP,v:1,made:today(),prefs,days});
function unpack(text){ // what a backup holds, checked piece by piece; nothing if it isn't one. lost = exercises that make no sense
let b;try{b=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))}catch{}
if(b?.app!==APP)return;
const p=Object(b.prefs),r={p:chosen(p),hidden:Object(p.hidden),list:[],lost:0};
if(fits('body',p.lb))r.p.lb=+p.lb;if(p.sex==='m'||p.sex==='f')r.p.sex=p.sex;if([0,1,2].includes(p.exp))r.p.exp=p.exp;
for(const[d,list]of Object.entries(Object(b.days)))for(const e of Array.isArray(list)?list:[]){
if(!DATE.test(d)||ymd(at(d))!==d||!good(e)||!e.v.every((x,i)=>fits(BY[e.m].f[i],x))){r.lost++;continue}
r.list.push({d,id:e.id,e:{...metric({id:e.id,m:e.m,v:e.v,t:+e.t||0,...e.km&&{km:1}}),...fits('body',e.p?.lb)&&{p:person(e.p)}}})}
return r}
function restore(text){ // adds a backup to the log; its settings take over
const b=unpack(text);if(!b)return false;
const todo=[],back=[],on=new Set,was=x=>x?1:0;let set=false; // back = the way things were
for(const q of b.list){const old=(days[q.d]||[]).find(e=>e.id===q.id);if(old&&[old.m,old.t,...old.v].join()===[q.e.m,q.e.t,...q.e.v].join())continue;
todo.push(q);back.push({d:q.d,id:q.id,...old&&{e:old}});on.add(q.d)}
const now={...prefs,...chosen(prefs)},p=Object.keys(b.p).filter(k=>(now[k]??'')!==b.p[k]);
if(p.length){set=true;todo.push({p:Object.fromEntries(p.map(k=>[k,b.p[k]]))});back.push({p:Object.fromEntries(p.map(k=>[k,prefs[k]??'']))})}
for(const{id}of M)if(was(b.hidden[id])!==was(prefs.hidden[id])){set=true;todo.push({h:id,on:was(b.hidden[id])});back.push({h:id,on:was(prefs.hidden[id])})}
shut();const lost=b.lost?` ${plural(b.lost,'exercise')} couldn’t be read.`:'';
if(!todo.length)say('Everything in that backup is already here.'+lost);
else{change(todo);say(`Restored ${and([on.size&&plural(on.size,'day')+' of workouts',set&&'your settings'].filter(Boolean))}.`+lost,()=>change(back))}
return true}
const take=text=>restore(text)||($('#p-load .say').textContent='That isn’t a Muscle Museum backup. In the other copy of the app, go to Settings, tap Back up, then Copy.');
$('#paste').addEventListener('focus',()=>$('#p-load').classList.add('typing')); // to the top, clear of the keyboard
$('#paste').addEventListener('input',e=>{if(e.target.value.trim())take(e.target.value)});
$('#pick-file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(f)take(f.size<3e7?await f.text().catch(()=>''):'')});
$('#p-load').addEventListener('close',()=>{$('#p-load').classList.remove('typing');$('#paste').value='';$('#p-load .say').textContent='';/*[web]*/$('#paste').hidden=true/*[/]*/});

/* ---------- messages with undo ---------- */
let undo=null,timer=0;
function say(text,back){undo=back||null;const t=$('#toast');t.hidden=false;t.firstElementChild.textContent=text;t.lastElementChild.hidden=!back;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,back?7000:4000)}
$('#toast button').onclick=()=>{$('#toast').hidden=true;undo?.()};

/* ---------- taps ---------- */
let hold=0,held=false,quiet=-1e3;const place={};
function tab(t,top){if(t===S.tab&&!top)return scrollTo({top:0,behavior:'smooth'}); // tapping the tab you are on goes to its top
place[S.tab]=scrollY;S.tab=t;draw();scrollTo(0,top?0:place[t]||0)}
const go={
tab(b){tab(b.dataset.t)},
weigh(){dial(YOU)},
dial(b){dial(BY[b.dataset.m],+b.dataset.i)},
add(b){const m=BY[b.dataset.m],text=nums(m.id),r=judge(m,text);
if(tapped[0]===m.id&&performance.now()-tapped[1]<600)return; // a double tap adds once
if(!r.go)return dial(m,Math.max(0,text.indexOf(''))); // numbers missing: the wheels ask for them
put(m,r.v,text)},
keys(){D.keys=!D.keys;if(!D.keys)D.v=D.v.map((x,i)=>fits(D.m.f[i],x)?typed(num(x)):begin()[i]);face(D.i)},
pick(b){const k=b.dataset.k,l=LISTS[k];
if(!l){const p=$('#p-'+k);if(k==='hid')drawHidden();if(k==='skin'||k==='second')p.firstElementChild.after($('#try'));p.showModal();p.scrollTop=0;p.querySelector('h2').focus();return}
$('#menu').innerHTML=`<div class="head"><h2 id="n-name" tabindex="-1">${l[0]}</h2><button class="x" data-a="shut" aria-label="Close">${CROSS}</button></div>${l[2]?`<p class="sub">${l[2]}</p>`:''}
<div class="pad"><div class="card opts" role="group" aria-labelledby="n-name">${l[1].map(([v,n])=>`<button data-a="opt" data-k="${k}" data-v="${v}" aria-pressed="${v===picked(k)}">${n}${TICK}</button>`).join('')}</div></div>`;$('#menu').showModal();$('#n-name').focus()},
opt(b){const{k,v}=b.dataset;shut();change({p:{[k]:k==='exp'?+v:v}})},
grp(b){S.grp=b.dataset.g;draw();const y=$('#list').getBoundingClientRect().top-$('#nav').offsetHeight;if(y<0)scrollBy(0,y);b.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})},
more(){S.more=!S.more;update()},
day(b){S.more=false;S.sel=b.dataset.d===today()?null:b.dataset.d;update()},
now(){S.more=false;S.sel=null;update();$('#nav').scrollTo(0,0)},
edit(b){const id=b.dataset.id,e=days[cur()].find(e=>e.id===id);dial(BY[e.m],0,{id})},
del(){const{d}=D,e=being();shut();change({d,id:e.id});say(`${BY[e.m].n} deleted.`,()=>change({d,id:e.id,e}))},
hide(b){if(performance.now()-quiet<350)return;quiet=performance.now();const m=BY[b.dataset.m];change({h:m.id,on:1});say(`${m.n} hidden. Find it in Settings.`,()=>change({h:m.id,on:0}))},
show(b){const m=BY[b.dataset.m];if(hidden().length<2){shut();change({h:m.id,on:0});return say(`${m.n} is back in your log.`)}
shownNow=m.n;change({h:m.id,on:0});$('#hid .show').focus({preventScroll:true})},
all(){const h=hidden().map(m=>m.id);shut();change(h.map(h=>({h,on:0})));say('Every exercise is back in your log.',()=>change(h.map(h=>({h,on:1}))))},
step(b){if(held){held=false;return}step(b)},
per(b){S.per=b.dataset.p;S.bar=null;draw()},
by(b){S.by=b.dataset.by;draw()},
bar(b){choose(b.dataset.k)},
visit(){const k=S.bar;if(k.length<10){S.per='month';S.ref=k===today().slice(0,7)?null:k+'-01';S.bar=null;draw();return scrollTo(0,0)}
S.more=false;S.sel=k===today()?null:k;tab('log',true)},
async copy(){const text=pack();let ok=true;
try{await navigator.clipboard.writeText(text)}catch{const x=document.createElement('textarea');x.value=text;$('#p-save').append(x);x.select();ok=document.execCommand('copy');x.remove()}
if(ok)shut();say(ok?/*[claude]*/'Copied. Now open the other copy of this app, tap Restore in Settings, and paste.'/*[/]*//*[web]*/'Copied. Paste it somewhere safe, or into Restore in another copy of this app.'/*[/]*/:'This browser didn’t allow copying.')},
/*[web]*/async file(){const name=`${APP} ${today()}.json`,f=new File([pack()],name,{type:'application/json'});
try{if(navigator.maxTouchPoints>1&&navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});
else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}}
catch(e){if(e.name!=='AbortError')say('That didn’t work. Try Copy as text instead.');return} // closed without saving
try{localStorage.setItem(SAVED,today())}catch{}shut();update();say('Backup saved.')},
async paste(){let text='';try{text=await navigator.clipboard.readText()}catch{const x=$('#paste');x.hidden=false;return x.focus()} // not allowed: paste it by hand
take(text)},
/*[/]*/look(b){const m=BY[b.dataset.m],z=m.g==='cardio'?'all':m.g!=='legs'?'torso':m.on.calf?'legs':'thigh',l=last[m.id],rest=Object.keys(m.mus).filter(x=>!m.main.includes(x));
const facts=(t,xs,c)=>xs.length?`<h3>${t}</h3><ul>${xs.map(x=>`<li><i style="--c:var(--${c})"></i><p><b>${cap(part(m,x))}.</b> ${about(m,x)}</p></li>`).join('')}</ul>`:'';
$('#sheet').innerHTML=`<div class="head"><h2 id="s-name" tabindex="-1">${m.n}</h2><button class="x" data-a="shut" aria-label="Close">${CROSS}</button></div>
<div class="both"><figure>${crop('f '+z,lights(m))}<figcaption>Front</figcaption></figure><figure>${crop('b '+z,lights(m))}<figcaption>Back</figcaption></figure></div>
<div class="facts">${facts('Does most of the work',m.main,'hot')}${facts('Helps',rest,'warm')}<p>${l?`Last done ${ago(l.d)<2?'':'on '}${when(l.d)}: ${set(m,l.v)}.`:'Not logged yet.'}</p></div>`;
$('#sheet').showModal();$('#s-name').focus();$('#sheet').scrollTop=0},
shut};
for(const t of['keydown','pointerdown'])document.addEventListener(t,()=>document.documentElement.classList.toggle('keyed',t==='keydown'),true);
document.addEventListener('click',e=>{if(performance.now()-shutAt<350&&!e.target.closest('dialog')){e.preventDefault();e.stopPropagation()}},true); // the second half of a double tap that closed a sheet
let beside=false;document.addEventListener('pointerdown',e=>{const d=$('dialog[open]'),r=d?.getBoundingClientRect();beside=e.target===d&&!(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)},true);
document.addEventListener('click',e=>{if(e.target.matches('dialog'))return beside&&shut(); // a tap beside a sheet closes it, one that only ends there doesn't: the sheet can move under the finger
const b=e.target.closest('[data-a]');if(b)go[b.dataset.a](b)});
document.addEventListener('submit',e=>{e.preventDefault();commit()});
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-a=step]');held=false;if(!b)return;let n=0;
const more=()=>{if(!b.isConnected)return;held=true;step(b);hold=setTimeout(more,n++<8?120:50)};hold=setTimeout(more,420)});
for(const x of['pointerup','pointercancel'])document.addEventListener(x,()=>clearTimeout(hold),true);
document.addEventListener('contextmenu',e=>{if(e.target.closest('[data-a=step],.wheel'))e.preventDefault()});
/* slide a finger along the bars, or move the mouse over them */
for(const x of['pointerdown','pointermove'])document.addEventListener(x,e=>{const p=e.target.closest?.('.bars');if(!p)return;
const r=p.getBoundingClientRect(),b=p.children[Math.floor((e.clientX-r.left)/r.width*p.children.length)];if(b&&!b.disabled&&b.dataset.k!==S.bar)choose(b.dataset.k)});
const move=n=>{const d=shift(cur(),n);if(d>today())return;S.more=false;S.sel=d===today()?null:d;update()};
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);
const turn=n=>{const s=span(S.per,S.ref||today()),r=n<0?shift(s.from,-1):shift(s.to,1);if(r>today())return;S.ref=span(S.per,r).to>=today()?null:r;S.bar=null;draw()};
$('#older').onclick=()=>turn(-1);$('#newer').onclick=()=>turn(1);
addEventListener('online',()=>{clearTimeout(again);flush()});
let date=today();const tick=()=>{if(date!==today()){date=today();update()}};
setInterval(tick,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();flush()}});

/*[web]*/@@WEB@@

/*[/]*//* ---------- start, keeping what was typed if the page is updated while open ---------- */
function start(d){if(!d?.open&&!Object.keys(d?.v||{}).length)d={...d,...draft()};
for(const k in S)if(d?.[k]!==undefined)S[k]=d[k];
if(S.tab==='hid')S.tab='set'; // it was a tab of its own at first
const whole=(id,v)=>BY[id]&&Array.isArray(v)&&v.length===BY[id].f.length;
S.v={...S.v};if(S.open&&!S.open.id){S.v[S.open.m]=S.open.v;S.open=null} // from the first version
for(const id in S.v)if(whole(id,S.v[id]))S.v[id]=S.v[id].map((x,i)=>fits(BY[id].f[i],x)?typed(num(x)):'');else delete S.v[id];
if(S.open)S.open=S.open.typed&&whole(S.open.m,S.open.v)?{d:cur(),...S.open}:null;
if(!d.km){const swap=v=>v.map((x,i)=>i===2&&num(x)>0?typed(num(x)*MILE):x); // put in in miles, before the app used km
if(S.v.treadmill)S.v.treadmill=swap(S.v.treadmill);if(S.open?.m==='treadmill')S.open={...S.open,v:swap(S.open.v)}}
build0();draw();connect()}
/*[claude]*/window.claude?.hot?.snapshot?.(()=>({...S}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});/*[/]*//*[web]*/start({});if(brandNew())guide(true);/*[/]*/
}
