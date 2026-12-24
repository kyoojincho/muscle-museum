// The pictures in How to use: real screens of the app with made-up workouts, in light and dark.
//   node src/guide.js       after a build, whenever the app looks different; then build again, so that phones fetch the new ones
const fs=require('fs'),path=require('path');const {chromium,open}=require('../tests/lib.js');
const OUT=process.env.OUT||path.join(__dirname,'..','guide'),W=360,H=430,SHARP=2.25; // the size of a picture in the app, and how many dots to each point
const K=274/390,TOP=38; // how much smaller the screen is on the phone in the picture, and the strip with the clock
/* the day it is in the pictures, and what was logged up to then: a bit more every time */
const NOW=[2026,4,22],clock=`{const T=new Date(${NOW},18,5).getTime(),D=Date;Date=class extends D{constructor(...a){a.length?super(...a):super(T)}static now(){return T}}}
Object.defineProperty(Navigator.prototype,'standalone',{get:()=>true});`;
const two=n=>String(n).padStart(2,'0'),ago=n=>{const d=new Date(NOW[0],NOW[1],NOW[2]-n);return`${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`};
const you={lb:170,sex:'m',exp:0},PLAN=[[['row',100,3,10],['curl',45,3,12],['crunch',70,3,15]],[['legpress',180,3,12],['seatedcurl',80,3,12],['standcalf',130,3,15]],[['pulldown',100,3,12],['legext',90,3,12],['chestpress',100,3,12]]];
const DAYS=[[21,8,1],[18,14,1],[16,11,1],[14,18,2],[11,16,1],[9,22,2],[7,19,1],[4,25,1],[2,21,2],[0,27,2]]; // days ago, minutes on the treadmill, which plan
const store=look=>{let n=0;const s={'x/prefs':{...you,hidden:{},...look}};for(const[a,min,k]of DAYS)s['x/'+ago(a)]={date:ago(a),e:[['treadmill',min,1,min/10],...PLAN[k]].map(([m,...v],i)=>({id:'g'+ ++n,m,v,t:new Date(NOW[0],NOW[1],NOW[2]-a,17,30+i).getTime(),p:you}))};return s};

(async()=>{const b=await chromium.launch();fs.mkdirSync(OUT,{recursive:true});
const app=(dark,look={})=>open(b,{store:store(look),w:390,h:Math.round((H-14-TOP)/K),dark,dpr:2,before:clock});
const uri=buf=>'data:image/png;base64,'+buf.toString('base64');
const css=(g,...names)=>g.evaluate(names=>names.map(n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n)),names);
const around=(g,tap)=>tap?g.evaluate(tap=>{const b=document.querySelector(tap),r=document.createRange();r.selectNodeContents(b);const a=(b.matches('.cta,.add')?b:r).getBoundingClientRect();return[a.left,a.top,a.width,a.height]},tap):null; // a button with a colour, or the words and the drawing of one without
/* the whole screen, on a phone: the clock goes above it. tap: what gets a ring */
const screen=async(g,tap)=>{const[field,on]=await css(g,'field','on');return{uri:uri(await g.screenshot()),field,on,t:await around(g,tap)}};
/* a part of the page, from the top of one thing to the bottom of another */
const part=async(g,from,to,tap,more=[0,0])=>{await g.evaluate(s=>scrollBy(0,document.querySelector(s).getBoundingClientRect().top-120),from);
const r=await g.evaluate(([from,to])=>{const q=s=>document.querySelector(s).getBoundingClientRect(),a=q(from),z=q(to);return{x:14,y:a.top,width:innerWidth-28,height:z.bottom-a.top}},[from,to]);r.y-=more[0];r.height+=more[0]+more[1];
const t=await around(g,tap),[bg]=await css(g,'bg');return{uri:uri(await g.screenshot({clip:r})),...r,bg,t:t&&[t[0]-r.x,t[1]-r.y,t[2],t[3]]}};
const ring=(t,k,p)=>t?`<u style="left:${t[0]*k-p[0]}px;top:${t[1]*k-p[1]}px;width:${t[2]*k+2*p[0]}px;height:${t[3]*k+2*p[1]}px"></u>`:'';
const phone=(s,css='')=>`<div class="phone" style="${css}"><p style="background:${s.field};color:${s.on}"><b>9:41</b><i></i><svg viewBox="0 0 26 12" width="25" height="12"><rect x=".5" y=".5" width="22" height="11" rx="3.500" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="19" height="8" rx="2" fill="currentColor"/><path d="M24 4v4c1-.3 1.500-1 1.500-2S25 4.300 24 4z" fill="currentColor" opacity=".6"/></svg></p><div><img src="${s.uri}">${ring(s.t,K,[7,3])}</div></div>`;
const card=(p,bottom,k=.86)=>`<div class="card" style="background:${p.bg};bottom:${bottom}px"><div style="width:${p.width*k}px;height:${p.height*k}px"><img src="${p.uri}">${ring(p.t,k,p.t&&p.t[2]>50?[4,4]:[9,6])}</div></div>`;
const mark={};const save=async(name,dark,html)=>{ // mark: the colour of the rings, dark and light
const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:SHARP}),g=await c.newPage();
await g.setContent(`<style>*{box-sizing:border-box;margin:0}html,body{background:transparent;overflow:hidden}body{position:relative;width:${W}px;height:${H}px;font-family:Archivo,system-ui,sans-serif}
img{display:block;width:100%}.phone div,.card div{position:relative}
.phone{position:absolute;top:2px;left:36px;width:288px;height:560px;padding:7px;border-radius:46px;background:#050506;box-shadow:0 0 0 1px ${dark?'#fff3':'#0003'};overflow:hidden}
.phone p{position:relative;display:flex;align-items:center;justify-content:space-between;height:${TOP}px;padding:2px 22px 0 26px;border-radius:39px 39px 0 0;font-size:14px}.phone p b{font-weight:700}
.phone p i{position:absolute;left:50%;top:9px;width:78px;height:23px;margin-left:-39px;border-radius:12px;background:#050506}
.card{position:absolute;left:50%;transform:translateX(-50%);padding:13px;border-radius:20px;box-shadow:0 0 0 1.500px ${dark?'#ffffff2e':'#0000001a'},0 16px 20px -12px ${dark?'#000b':'#2008'}}
u{position:absolute;border:3px solid ${mark[dark]};border-radius:14px;box-shadow:0 0 0 4px ${mark[dark]}40}</style>${html}`);
await g.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));const png=await g.screenshot({omitBackground:true});
const webp=await g.evaluate(async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.84)},uri(png));
fs.writeFileSync(path.join(OUT,`${name}-${dark?'dark':'light'}.webp`),Buffer.from(webp.split(',')[1],'base64'));await c.close()};

const set=async dark=>{
const g=await app(dark);[mark[dark]]=await css(g,'field');const still=()=>g.waitForTimeout(120),top=async(s,room)=>{await g.evaluate(([s,room])=>scrollTo(0,s?document.querySelector(s).getBoundingClientRect().top+scrollY-room:0),[s,room]);await still()};
{const log=await screen(g);await save('4',dark,phone(log)+card(await part(g,'#m-chestpress .pic','#m-chestpress .add','#m-chestpress .add'),12))}
await top('#m-legpress',104);
{const list=await screen(g);await save('3',dark,phone(list)+card(await part(g,'#m-hacksquat .pic','#m-hacksquat .pic','#m-hacksquat .hide'),66))}
await g.tap('.tabs [data-t=tot]');await g.tap('[data-p=month]');await top();
{const month=await screen(g,'.tabs [data-t=tot]');await save('5',dark,phone(month)+card(await part(g,'#tot .plot','#tot .plot',null,[12,26]),62,.8))}
await g.tap('.tabs [data-t=set]');await top();
{const all=await screen(g,'.tabs [data-t=set]');await save('1',dark,phone(all)+card(await part(g,'#t-set section:nth-of-type(2) h2','#t-set section:nth-of-type(2) .card'),62))}
await g.tap('.opt[data-k=skin]');await g.waitForTimeout(400);
const box=await g.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),a=q('#skin-orange+label'),z=q('#skin-gold+label');return{x:14,y:a.top-8,width:innerWidth-28,height:z.bottom-a.top+10}}),[bg]=await css(g,'bg');
const pick={uri:uri(await g.screenshot({clip:box})),...box,bg};
const[l,m,r]=await Promise.all([{theme:'pink',second:'navy'},{theme:'orange',second:'yellow'},{theme:'green',second:'white'}].map(async x=>{const g=await app(dark,x),s=await screen(g);await g.context().close();return s}));
await save('2',dark,phone(l,'transform:translate(-52px,-10px) rotate(-5deg) scale(.76)')+phone(r,'transform:translate(52px,-10px) rotate(5deg) scale(.76)')+phone(m,'transform:translate(0,-38px) scale(.84)')+card(pick,12));
if(g.errs.length)throw Error(g.errs);await g.context().close()};
await Promise.all([set(true),set(false)]);await b.close();
console.log(fs.readdirSync(OUT).sort().map(f=>f+' '+(fs.statSync(path.join(OUT,f)).size/1024).toFixed(0)+' KB').join(', '))})();
