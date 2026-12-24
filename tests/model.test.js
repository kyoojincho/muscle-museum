const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.env.PAGE||__dirname+'/../index.html','utf8');
const src=html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
const c={};vm.createContext(c);vm.runInContext(src+';Object.assign(globalThis,{M,BY,MUSCLE,FIELD,GROUP,work,tally,read,num,KG,RATE})',c);
const {M,BY,MUSCLE,FIELD,GROUP,tally,read,num}=c,MI=1.609344;
const work=(m,v,...x)=>c.work(m,m===c.BY.treadmill?[v[0],v[1],v[2]*MI]:v,...x); // the checks below give runs in miles, as the College's examples do; the app takes km
const near=(a,b,t,m)=>assert(Math.abs(a-b)<=t,`${m}: got ${a}, wanted ${b} ± ${t}`);
const man={lb:180,sex:'m',exp:0},kg=180*.45359237;
// structure
assert.equal(new Set(M.map(m=>m.id)).size,M.length,'ids unique');
console.log('machines',M.length,GROUP.map(([g])=>g+' '+M.filter(m=>m.g===g).length).join(', '));
for(const m of M){assert(m.f.every(f=>FIELD[f]),m.id+' fields');assert(Object.keys(m.mus).every(x=>MUSCLE[x]),m.id+' muscles');assert(GROUP.some(([g])=>g===m.g));assert(m.f.length>=2&&m.f.length<=3)}
// hand-worked checks
const mets=(k,min)=>k*200/(3.5*kg*min);
let r=work(BY.treadmill,[30,0,3],man);            // 6 mph flat: VO2 = .2*160.93+3.5 = 35.69
near(r.k,35.687*kg*30/200,1,'run 6 mph');console.log('run 6 mph flat 30 min',r.k.toFixed(0),'kcal',mets(r.k,30).toFixed(1),'METs',r.g.toFixed(2),'g',r.say);
r=work(BY.treadmill,[30,0,1.5],man);              // 3 mph flat: VO2 = .1*80.47+3.5 = 11.55
near(r.k,11.547*kg*30/200,1,'walk 3 mph');console.log('walk 3 mph flat',r.k.toFixed(0),mets(r.k,30).toFixed(1),'METs');
r=work(BY.treadmill,[30,12,1.5],man);             // 3 mph 12%: + 1.8*80.47*.12 = 17.38
near(r.k,(11.547+17.381)*kg*30/200,1,'walk 12%');console.log('walk 3 mph 12%',r.k.toFixed(0),mets(r.k,30).toFixed(1),'METs',r.g.toFixed(2),'g');
for(const mph of [2,3,3.7,4,4.5,5,6,8]){const q=work(BY.treadmill,[60,0,mph],man);console.log('  ',mph,'mph',mets(q.k,60).toFixed(1),'METs')}
let last=0;for(let mph=2;mph<=12;mph+=.1){const k=work(BY.treadmill,[60,1,mph],man).k;assert(k>last,'faster burns more at '+mph);last=k}
r=work(BY.rower,[8,2000],man);const w=2.8/(480/2000)**3;near(r.k,((4*.8604*w+1.714*180)*8/60),.5,'row 2k in 8:00');console.log('row 2000 m in 8 min',w.toFixed(0),'W',r.k.toFixed(0),'kcal',r.say);
assert.equal(r.say,'2:00 per 500 metres');
r=work(BY.stairs,[10,37.5],man);near(mets(r.k,10),9.3,.1,'stairs at 60 steps/min match the Compendium 9.3');console.log('stairs 60/min',mets(r.k,10).toFixed(2),'METs',r.say);
r=work(BY.bike,[20,10],{lb:176,sex:'m',exp:0});console.log('bike level 10',(r.k*200/(3.5*176*.45359*20)).toFixed(1),'METs (Compendium 101-125 W: 6.8)',r.say);
near(r.k*200/(3.5*176*.45359*20),6.8,.3,'bike 125 W');
near(mets(work(BY.elliptical,[20,5],man).k,20),5,.01,'elliptical moderate');near(mets(work(BY.elliptical,[20,15],man).k,20),9,.01,'elliptical vigorous');
near(mets(work(BY.spinbike,[20,6],man).k,20),9,.01,'spin class');
assert(work(BY.treadmill,[10,0,5],man).bad,'30 mph refused');assert(!work(BY.treadmill,[10,0,2],man).bad);
// weights: energy per minute should sit in the Compendium's 3.5-6 METs at usual loads
console.log('\nweights, 3 x 10 at a usual weight, 180 lb man, first year');
for(const m of M.filter(m=>!m.calc)){const usual=Math.round(m.r*180/5)*5,v=[m.f[0]==='help'?Math.round((1-m.r)*180/5)*5:m.f[0]==='plus'?0:usual,3,10],q=work(m,v,man),min=3*(m.f[2]==='side'?2:1)*(10*4+80)/60;
const x=mets(q.k,min);console.log('  '+m.n.padEnd(27),String(v[0]).padStart(4),'lb',q.k.toFixed(0).padStart(4),'kcal',x.toFixed(1),'METs',q.g.toFixed(1).padStart(5),'g');assert(x>2.4&&x<6.5,m.id+' METs '+x);assert(q.g>.5&&q.g<22,m.id+' grams '+q.g)}
{const w=M.filter(m=>!m.calc),avgMet=w.reduce((a,m)=>{const v=[m.f[0]==='help'?(1-m.r)*180:m.f[0]==='plus'?0:m.r*180,3,10];return a+mets(work(m,v,man).k,3*(m.f[2]==='side'?2:1)*2)},0)/w.length;console.log('  average',avgMet.toFixed(2),'METs');near(avgMet,3.5,.1,'average over the weight machines')}
// calibration: ten weeks x 3 full-body sessions, 78 kg man in his first year -> 1.53 kg (Benito 2020)
const avg={lb:172,sex:'m',exp:0},full=['legpress','legext','seatedcurl','standcalf','chestpress','pulldown','row','shoulder','lowback','crunch','curl','triext'];
const ses=tally(full.map((id,i)=>({id:i,m:id,v:[BY[id].r*172,3,10]})),avg);
console.log('\nfull-body session',ses.k.toFixed(0),'kcal',ses.g.toFixed(1),'g; x30 =',(ses.g*30/1000).toFixed(2),'kg');near(ses.g*30/1000,1.53,.12,'ten-week total');
// behaviour
const lp=(v,me=man,vol)=>work(BY.legpress,v,me,vol).g;
assert(lp([200,3,10])>lp([100,3,10]),'more weight, more muscle');assert(lp([200,4,10])>lp([200,3,10]));assert(lp([200,3,12])>lp([200,3,10]));
near(lp([200,4,10])/lp([200,2,10]),Math.SQRT2,.001,'twice the sets is 1.41 x');
assert(lp([5,3,10])<.3,'5 lb leg press is next to nothing: '+lp([5,3,10]));assert.equal(lp([0,3,10]),0);
const one=tally([{id:'a',m:'legpress',v:[200,3,10]}],man),split=tally([1,2,3].map(i=>({id:i,m:'legpress',v:[200,1,10]})),man);
near(split.g,one.g,1e-9,'three single sets add up to one entry of three');near(split.k,one.k,1e-9,'same for calories');
near(lp([200,3,10],{...man,exp:2})/lp([200,3,10]),.25/Math.sqrt(1.6),.001,'third-year lifter');
const wo=tally(full.map((id,i)=>({id:i,m:id,v:[BY[id].r*140*.7,3,10]})),{lb:140,sex:'f',exp:0});console.log('140 lb woman, same session',wo.k.toFixed(0),'kcal',wo.g.toFixed(1),'g');
assert(work(BY.pullup,[80,3,8],man).g<work(BY.pullup,[20,3,8],man).g,'less help is harder');assert(work(BY.pullup,[400,3,8],man).k>0,'more help than body weight does not go negative');
// reading typed numbers
assert.equal(num('4,200'),4200);assert.equal(num('2,5'),2.5);assert.equal(num('2.5'),2.5);assert(Number.isNaN(num('')));assert(Number.isNaN(num('abc')));assert.equal(num('12,400.5'),12400.5);
let q=read(BY.treadmill,['30','0','']);assert(!q.ok&&q.miss[0]==='kilometres');q=read(BY.treadmill,['30','0','0']);assert(!q.ok&&q.odd[0]==='kilometres');q=read(BY.legpress,['abc','3','10']);assert(q.odd[0]==='pounds');assert(read(BY.legpress,['140','3','10']).ok);
console.log('\nall model checks passed');
// OLD=/path/to/an/earlier/index.html: the same exercise gives the same numbers as in that version
if(process.env.OLD){const o={};vm.createContext(o);vm.runInContext(fs.readFileSync(process.env.OLD,'utf8').match(/<script id="model">([\s\S]*?)<\/script>/)[1]+';Object.assign(globalThis,{M,BY,work,FIELD})',o);let n=0,top=0;
if(o.FIELD.mi){for(const min of[1,10,23.5,30,60,90])for(const inc of[0,.5,2,7.5,15])for(const mi of[.05,.25,.5,1,1.5,2.75,3,4.4,6.2,13.1])for(const me of[man,{lb:128.5,sex:'f',exp:2}]){const a=o.work(o.BY.treadmill,[min,inc,mi],me),b=c.work(c.BY.treadmill,[min,inc,mi*MI],me);top=Math.max(top,Math.abs(a.k-b.k)/a.k,Math.abs(a.g-b.g)/a.g);n++}assert(top<1e-9,'biggest difference '+top);
for(const m of c.M)if(m.id!=='treadmill'){const v=m.f.map(f=>({min:25,lvl:8,eff:6,fl:60,m:4000,lb:90,help:60,plus:10,sets:3,reps:12,side:12})[f]);const a=o.work(o.BY[m.id],v,man),b=c.work(m,v,man);assert(a.k===b.k&&a.g===b.g,m.id);n++}
console.log(n,'runs and exercises give the same calories and muscle as the version before')}
r=c.work(BY.treadmill,[30,0,5],man);assert.equal(r.say,'10 km/h');assert(!r.bad);assert.match(c.work(BY.treadmill,[10,0,5],man).bad,/^That works out to 30 km\/h\. Check the minutes and kilometres\.$/);assert(!c.work(BY.treadmill,[60,0,24],man).bad)}
// new in this version: pictures, grams by muscle, sets
{const c2={};vm.createContext(c2);vm.runInContext(src+';Object.assign(globalThis,{M,part,about,names:M.map(m=>m.n)})',c2);
const parts=new Set(['trap','chest','df','ds','dr','bi','tri','lat','low','obl','abs','abd','add','quad','ham','glute','calf','sol']);
const crop=eval('('+html.match(/const CROP=(\{[\s\S]*?\n[^\n]*\});/)[1]+')');
for(const m of c2.M){assert(Object.keys(m.on).length&&Object.keys(m.on).every(p=>parts.has(p)),m.id+' parts');assert(Object.values(m.on).some(w=>w===1),m.id+' has a main muscle in its picture');assert(m.main.length);
for(const x in m.mus){assert(c2.part(m,x)&&!/undefined/.test(c2.part(m,x)));assert(/\.$/.test(c2.about(m,x)),m.id+x)}
for(const s of['m','f'])for(const k of m.pic.includes(' ')?[m.pic]:['f '+m.pic,'b '+m.pic])assert(crop[s][k],m.id+' '+s+' '+k)}
for(const v of['mf','mb','ff','fb'])assert(html.includes(`<g id="${v}">`));
const t=tally([{id:'a',m:'treadmill',v:[30,1,3]},{id:'b',m:'legpress',v:[200,3,10]},{id:'c',m:'rotation',v:[70,2,12]}],man);
assert.equal(t.sets,5);near(Object.values(t.area).reduce((a,b)=>a+b,0),t.g,1e-9,'grams by muscle add up');near(Object.values(t.by).reduce((a,b)=>a+b.k,0),t.k,1e-9,'calories add up');
assert.equal(c2.part(c2.M.find(m=>m.id==='outer'),'abd'),'outer thighs');assert.equal(c2.part(c2.M.find(m=>m.id==='rearfly'),'delt'),'rear shoulders');
console.log('pictures, names and totals ok')}
