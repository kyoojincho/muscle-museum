// Opens the app in a phone-sized browser. The web version is served from here, the way GitHub Pages does it;
// KIND=claude PAGE=/path/to/page.html checks the version for Claude instead, with a stand-in for the account it saves to.
const {chromium}=require('playwright');const fs=require('fs'),http=require('http'),path=require('path');
const KIND=process.env.KIND||'web',ROOT=path.resolve(process.env.ROOT||path.join(__dirname,'..')),PAGE=process.env.PAGE||path.join(ROOT,'index.html');
const TYPE={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',webmanifest:'application/manifest+json',png:'image/png',webp:'image/webp',woff2:'font/woff2',txt:'text/plain',json:'application/json'};
// swap: other contents for some files, to play a new version; down: no connection; hits: what was asked for
function serve(root=ROOT){const s={swap:{},down:false,hits:[]};return new Promise(ok=>{const h=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);s.hits.push(u);
if(s.down)return q.socket.destroy();if(u==='/muscle-museum'){r.writeHead(301,{location:'/muscle-museum/'});return r.end()}
const f=u.replace('/muscle-museum/','')||'index.html',p=path.join(root,f);if(!u.startsWith('/muscle-museum/')||!p.startsWith(root)||!(f in s.swap)&&!(fs.existsSync(p)&&fs.statSync(p).isFile())){r.writeHead(404);return r.end('no such file')}
r.writeHead(200,{'content-type':TYPE[f.split('.').pop()]||'application/octet-stream','cache-control':'max-age=600'});r.end(s.swap[f]??fs.readFileSync(p))});
h.listen(0,'127.0.0.1',()=>{h.unref();s.url=`http://127.0.0.1:${h.address().port}/muscle-museum/`;s.close=()=>{h.closeAllConnections?.();h.close()};ok(s)})})}
let site;const address=async()=>KIND==='claude'?'file://'+PAGE:(site||=await serve()).url;
const mock=fs.readFileSync(__dirname+'/mock.js','utf8');
// the same window.__T for the web version: what it has stored, written the way the account would hold it, and other tabs changing it
const plain=`(()=>{const B='muscle-museum/',at=p=>B+p.split('/').pop(),name=k=>'data/users/u_me/'+(k==='prefs'?'prefs':'log/days/'+k),set=Storage.prototype.setItem,del=Storage.prototype.removeItem,log=[];
if(!sessionStorage.seeded){set.call(sessionStorage,'seeded','1');if(!FIRST)set.call(localStorage,'gym-machine-log-seen','1');const s=SEED;for(const p in s)set.call(localStorage,at(p),JSON.stringify(s[p]))}
Storage.prototype.setItem=function(k,v){if(k.startsWith(B)){if(window.__T.full)throw new DOMException('full','QuotaExceededError');let b=v;try{b=JSON.parse(v)}catch{}log.push(['set',name(k.slice(B.length)),b])}return set.call(this,k,v)};
Storage.prototype.removeItem=function(k){if(k.startsWith(B))log.push(['delete',name(k.slice(B.length)),null]);return del.call(this,k)};
window.__T={log,fire:()=>dispatchEvent(new StorageEvent('storage',{key:B+'x'})),get store(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(B))try{o[name(k.slice(B.length))]=JSON.parse(localStorage.getItem(k))}catch{}}
return new Proxy(o,{set:(t,p,v)=>{t[p]=v;set.call(localStorage,at(p),JSON.stringify(v));return true}})}}})()`;
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const back=n=>{const d=new Date();d.setDate(d.getDate()-n);return ymd(d)};
const p={lb:180,sex:'m',exp:0};let n=0;
const D=(ago,list)=>[`data/users/u_me/log/days/${back(ago)}`,{date:back(ago),e:list.map(([m,...v],i)=>({id:'e'+(++n),m,v,t:Date.now()-ago*864e5-1e6+i*1000,p}))}];
const seed=()=>{n=0;return Object.fromEntries([['data/users/u_me/prefs',{lb:180,sex:'m',exp:0,hidden:{arc:1,ski:1,smithsquat:1}}],
D(0,[['treadmill',20,2,1.6],['legpress',180,3,10],['seatedcurl',80,3,12],['lowback',110,3,12]]),
D(2,[['elliptical',25,8],['chestpress',90,3,10],['pecdeck',80,3,12],['shoulder',60,3,10],['triext',50,3,12]]),
D(4,[['treadmill',30,1,3],['row',100,3,10],['pulldown',100,3,10],['curl',45,3,10],['lowback',100,3,12]]),
D(6,[['bike',30,9],['legext',90,3,12],['seatedcurl',75,3,12],['standcalf',140,3,15]]),
D(9,[['treadmill',30,1,2.9],['legpress',170,3,10],['crunch',70,3,15]]),
D(12,[['rower',20,4200],['chestpress',85,3,10],['row',95,3,10]])])};
const year=()=>{n=100;const st=seed(),plan=[[['legpress',170,3,10],['legext',85,3,12],['seatedcurl',70,3,12],['standcalf',130,3,15],['inner',90,3,12],['outer',95,3,12]],[['chestpress',85,3,10],['row',90,3,10],['pulldown',95,3,10],['curl',40,3,10],['triext',45,3,12]],[['treadmill',30,1,2.8],['lowback',95,3,12],['crunch',65,3,15],['shoulder',55,3,10]],[['bike',35,9],['rower',12,2500]]];
for(let a=14,i=0;a<330;a+=2+(i%3),i++){const[k,v]=D(a,plan[i%4].map(([m,...x])=>[m,...x]));st[k]=v}return st};
async function open(b,{store={},cfg={},dark=false,w=390,h=664,mocked=true,dpr=2,mobile=true,look=null,url='',before='',ua,first=false}={}){
const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,colorScheme:dark?'dark':'light',ignoreHTTPSErrors:true,...ua&&{userAgent:ua}});
c.setDefaultTimeout(6000);const g=await c.newPage();g.errs=[];g.on('pageerror',e=>g.errs.push('pageerror '+e.stack));g.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&g.errs.push(m.text()));
if(mocked)await g.addInitScript(KIND==='web'?plain.replace('FIRST',first).replace('SEED',()=>JSON.stringify(store)):`window.__T={delay:40,offline:false,store:${JSON.stringify(store)},log:[],never:false,noDb:false,cacheFirst:false,...${JSON.stringify(cfg)}};`+mock);
if(before)await g.addInitScript(before);
if(look)await g.addInitScript(l=>localStorage.setItem('gym-machine-log-look',JSON.stringify(l)),look);await g.goto(url||await address());await g.waitForTimeout(450);return g}
module.exports={KIND,ROOT,PAGE,serve,address,year,chromium,seed,open,back,ymd,get FILE(){return'file://'+PAGE}};
