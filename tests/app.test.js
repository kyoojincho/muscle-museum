// What the app does when it is used: node tests/app.test.js [part of a name]
const {KIND,chromium,seed,year,open,back,address,PAGE}=require('./lib');const assert=require('assert');
let pass=0;const only=process.argv[2];
(async()=>{const b=await chromium.launch();
const jobs=[],left=[];const account=/\bset\(\{|republish\(|'hot'|__T\.(kill|offline)|claude-share/; // checks of the connection to the Claude account
const t=(name,opt,fn)=>{if(only&&!name.includes(only))return;if(KIND==='web'&&(opt.cfg||opt.mocked===false||account.test(fn)))return left.push(name);for(let i=0;i<(+process.env.REPEAT||1);i++)jobs.push(()=>run(name,opt,fn))};
const run=async(name,opt,fn)=>{const g=await open(b,opt);const tx=s=>g.locator(s).first().innerText();
const store=()=>g.evaluate(()=>window.__T.store),q=()=>g.evaluate(()=>JSON.parse(localStorage.getItem('gym-machine-log-queue')||'[]')),wait=ms=>g.waitForTimeout(ms);
const set=o=>g.evaluate(o=>Object.assign(window.__T,o),o);
const box=(m,i)=>`#m-${m} .box:nth-child(${i+1}) .num`,shut=async()=>{await g.tap('dialog[open] [data-a=shut]');await wait(370)}; // a sheet ignores taps on what is behind it for a moment after closing
const type=async(...v)=>{if(!await g.isVisible('.boxes'))await g.tap('[data-a=keys]');for(let i=0;i<v.length;i++)if(v[i]!==null)await g.fill(`.boxes label:nth-child(${i+1}) input`,String(v[i]))};
const fill=async(m,...v)=>{await g.tap(box(m,0));await type(...v);await shut()}; // changes the numbers in a row, the way a person would when typing
const wheels=()=>g.locator('.wheel').evaluateAll(a=>a.map(w=>w.querySelector('.on').textContent)),save=()=>g.tap('#dial .cta'),saying=()=>g.locator('#dial .say').innerText();
const paint=async(k,v)=>{if(!await g.isVisible('#p-'+k)){if(await g.isVisible('dialog[open]'))await shut();await g.tap(`.opt[data-k=${k}]`)}await g.tap(`label[for=${k}-${v}]`)};
const choose=async(k,v)=>{if(await g.isVisible('dialog[open]'))await shut();await g.tap(`.opt[data-k=${k}]`);await g.tap(`#menu [data-v="${v}"]`);await wait(370)},row=k=>g.locator('#v-'+k).innerText();
const vals=m=>g.locator(`#m-${m} .num b`).evaluateAll(a=>a.map(b=>b.textContent==='–'?'':b.textContent)),add=m=>g.tap(`#m-${m} .add`),tab=async k=>{if(await g.isVisible('dialog[open]'))await shut();await g.tap(`.tabs [data-t=${k}]`)},out=m=>tx(`#m-${m} .out`),ready=m=>g.locator(`#m-${m} .add`).evaluate(e=>e.classList.contains('ready'));
// this browser can forget storage on a reload when the machine is busy, whatever the page; so hand it over
const hand=async()=>{const s=await g.evaluate(()=>({...localStorage}));await g.addInitScript(s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k]);if(s.mockstore&&window.__T)window.__T.store=JSON.parse(s.mockstore)},s)};
const reopen=async()=>{await hand();await g.reload()},republish=async()=>{await g.evaluate(()=>window.__T.republish(true));await hand();await g.reload()};
const v=k=>g.evaluate(k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim(),k);
try{await fn({shut,type,wheels,save,saying,paint,choose,row,reopen,republish,g,tx,store,q,wait,set,box,fill,vals,add,tab,out,ready,v});assert.deepEqual(g.errs,[],'no page errors');assert(!await g.evaluate(()=>window.__T?.overlap),'one write at a time per document');pass++;console.log('ok   '+name)}
catch(e){console.log('FAIL '+name+'\n     '+String(e.stack).split('\n').slice(0,6).join('\n     '));await g.screenshot({path:require('os').tmpdir()+`/fail-${name.replace(/\W+/g,'-').slice(0,40)}.png`});process.exitCode=1}
await g.context().close()};
const day=n=>'data/users/u_me/log/days/'+back(n),P='data/users/u_me/prefs',ME={[P]:{lb:180,sex:'m',exp:0,hidden:{}}};
const num=s=>+s.replace(/[^\d.]/g,'');

t('first open: works at once, asks for weight in a slim notice, saves settings by itself',{},async({g,tx,store,wait,tab,wheels,type,save,saying,choose,row})=>{
assert.equal(await tx('#cal'),'0');assert.equal(await g.locator('.m').count(),44);assert.equal(await g.locator('.m .num:visible').count(),123,'every number is in the list');
assert.deepEqual(await store(),{},'nothing written just by opening');assert.match(await tx('#ask'),/170 lb person/);
await g.tap('#ask button');assert.equal(await tx('#d-name'),'Body weight');assert.deepEqual(await wheels(),['170']);assert(await g.isVisible('#t-log'),'without leaving the log');
await type('30');assert.match(await saying(),/between 50 and 900/);await save();await wait(80);assert.deepEqual(await store(),{});assert(await g.isVisible('#dial'));
await type('182.5');await save();await wait(120);assert.match(await tx('#toast'),/Saved. Calories now use 182.5 lb/);assert.equal((await store())[P].lb,182.5);assert(!await g.isVisible('#ask'));
await wait(300);await tab('set');assert.equal(await row('lb'),'182.5 lb');assert.equal(await row('sex'),'Not set');await choose('sex','f');await choose('exp','1');assert.equal(await row('sex'),'Female');assert.equal(await row('exp'),'1 to 3 years');
assert.deepEqual((await store())[P],{lb:182.5,sex:'f',exp:1,hidden:{}})});

t('running: minutes, incline, km -> calories and muscle live, add, undo',{store:ME},async({g,tx,store,wait,fill,add,out,ready,vals,type,save,saying,shut})=>{
assert.deepEqual(await vals('treadmill'),['','0','']);assert(!await ready('treadmill'));assert.equal(await out('treadmill'),'');
assert.deepEqual(await g.locator('#m-treadmill .box span').allInnerTexts(),['min','incline %','km']);await g.tap('#m-treadmill .num');await type(30,2,4.83);assert.match(await tx('#dial .out'),/^473 cal, 1\.\d g muscle$/);assert.equal(await saying(),'9.7 km/h');
await type(30,2,30);assert.match(await saying(),/60 km\/h. Check the minutes and kilometres/);await save();await wait(100);assert.deepEqual(await store(),ME,'an impossible speed is not added');await shut();assert(!await ready('treadmill'));await add('treadmill');assert.match(await saying(),/60 km\/h/,'nor from the list');
await type(30,2,4.83);await shut();assert(await ready('treadmill'));assert.match(await out('treadmill'),/^473 cal, 1\.\d g muscle$/);await add('treadmill');await wait(150);
const d=(await store())[day(0)];assert.equal(d.date,back(0));assert.equal(d.e.length,1);assert.deepEqual(d.e[0].v,[30,2,4.83]);assert.equal(d.e[0].km,1);assert.deepEqual(d.e[0].p,{lb:180,sex:'m',exp:0});
assert.equal(await tx('#cal'),'473');assert.match(await tx('#toast'),/Treadmill added. Today: 473/);assert.match(await out('treadmill'),/^Today: 30 min, 473 cal/);
await g.tap('#toast button');await wait(150);assert.equal((await store())[day(0)],undefined,'empty day removed');assert.equal(await tx('#cal'),'0');assert.deepEqual(await vals('treadmill'),['30','2','4.83'],'the numbers are still there to correct')});

t('undo does not replace newer numbers',{store:seed()},async({g,store,wait,vals,fill,add,out})=>{
const n=(await store())[day(0)].e.length;await fill('chestpress',95);await add('chestpress');await fill('chestpress',105);await g.tap('#toast button');await wait(150);assert.deepEqual(await vals('chestpress'),['105','3','10']);assert.equal((await store())[day(0)].e.length,n);
await wait(300);await fill('chestpress',90);await add('chestpress');await wait(100);await g.tap('#toast button');await wait(150);assert.deepEqual(await vals('chestpress'),['90','3','10']);assert.equal((await store())[day(0)].e.length,n);assert.equal(await g.evaluate(()=>localStorage.getItem('gym-machine-log-draft')),null,'last time’s numbers are not kept as changed ones')});

t('lower back extension: pounds, sets, reps; heavier gives more of both',{store:ME},async({g,fill,out,vals})=>{
assert.deepEqual(await g.locator('#m-lowback .box span').allInnerTexts(),['lb','sets','reps']);assert.deepEqual(await vals('lowback'),['100','2','15']);
const get=async()=>(await out('lowback')).match(/[\d.]+/g).map(Number);await fill('lowback',70,3,10);const a=await get();await fill('lowback',140,3,10);const c=await get();assert(c[0]>a[0]&&c[1]>a[1],JSON.stringify([a,c]))});

t('same as last time is one tap',{store:seed()},async({g,store,wait,vals,add,out,ready})=>{
assert.deepEqual(await vals('chestpress'),['90','3','10']);assert(await ready('chestpress'));assert.match(await out('chestpress'),/^\d+ cal, [\d.]+ g muscle$/);const n=(await store())[day(0)].e.length;
await add('chestpress');await wait(150);const e=(await store())[day(0)].e;assert.equal(e.length,n+1);assert.deepEqual(e.at(-1).v,[90,3,10]);assert.match(await out('chestpress'),/^Today: 3 sets/);
await wait(700);await add('chestpress');await wait(150);assert.match(await out('chestpress'),/^Today: 6 sets/,'a second go adds up')});

t('Add without a number opens the wheels; a double tap adds once',{store:ME},async({g,tx,store,wait,add,wheels,type,save,saying,shut,vals})=>{
await add('bike');assert.equal(await tx('#d-name'),'Stationary bike');assert.deepEqual(await wheels(),['20','5'],'somewhere sensible to start');assert.match(await tx('#dial .sub'),/Scroll to your numbers/);await shut();assert.deepEqual(await vals('bike'),['',''],'just looking changes nothing');assert.equal(await g.evaluate(()=>localStorage.getItem('gym-machine-log-draft')),null);assert.deepEqual(await store(),ME);
await g.tap('#m-legpress .num');await type('');assert.equal(await saying(),'Put in the pounds.');await save();assert.equal(await g.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Pounds');
await type('abc');await save();assert.match(await saying(),/Check the pounds/);await type('5000');assert.match(await saying(),/Check the pounds/);await shut();assert.deepEqual(await vals('legpress'),['100','2','15'],'nonsense is dropped');
await g.tap('#m-legpress .num');await type(200,3,10);await shut();await g.evaluate(()=>{const b=document.querySelector('#m-legpress .add');b.click();b.click()});await wait(200);assert.equal((await store())[day(0)].e.length,1)});

t('plus and minus, and holding a button down',{store:ME},async({g,wait,vals})=>{
const plus='#m-legpress [data-n="1"]',minus='#m-legpress [data-n="-1"]',v0=async()=>(await vals('legpress'))[0];
assert.equal(await v0(),'100');await g.tap(minus);assert.equal(await v0(),'95');for(let i=0;i<3;i++)await g.tap(plus);assert.equal(await v0(),'110');await g.tap(minus);assert.equal(await v0(),'105');
const bx=await g.locator(plus).boundingBox();await g.mouse.move(bx.x+20,bx.y+20);await g.mouse.down();await wait(1500);await g.mouse.up();await wait(80);const v=+await v0();assert(v>=155,'held: '+v);await wait(250);assert.equal(+await v0(),v,'stops on release');
await g.tap(plus);assert.equal(+await v0(),v+5,'next tap still counts');
const l='#m-bike [data-i="1"]';await g.tap(l+'[data-n="1"]');assert.deepEqual(await vals('bike'),['','5'],'the first tap starts it off');for(let i=0;i<3;i++)await g.tap(l+'[data-n="1"]');assert.deepEqual(await vals('bike'),['','8'],'both numbers of a two-number machine step');for(let i=0;i<9;i++)await g.tap(l+'[data-n="-1"]');assert.equal((await vals('bike'))[1],'1','stops at the lowest')});

t('stepping back to last time leaves no trace',{store:seed()},async({g,out,vals,saying,shut})=>{assert.match(await out('legpress'),/^Today/);await g.tap('#m-legpress [data-n="1"]');assert.deepEqual(await vals('legpress'),['185','3','10']);assert.match(await out('legpress'),/^\d+ cal/);await g.tap('#m-legpress .num');assert.match(await saying(),/more adds less/);await shut();await g.tap('#m-legpress [data-n="-1"]');assert.match(await out('legpress'),/^Today/);assert.equal(await g.evaluate(()=>localStorage.getItem('gym-machine-log-draft')),null)});

t('hidden exercises: a row in Settings, a Show button for each, show all, undo',{store:seed()},async({g,tx,store,row,wait,tab,shut})=>{const names=()=>g.locator('#hid h3').allInnerTexts(),list=async()=>{await tab('set');await g.tap('.opt[data-k=hid]')};
assert.deepEqual(await g.locator('.tabs button').allInnerTexts(),['Log','Statistics','Settings']);assert(!await g.isVisible('#m-arc'));await tab('set');assert.equal(await row('hid'),'3');await tab('log');
await g.tap('#m-hacksquat .hide');await wait(120);assert(!await g.isVisible('#m-hacksquat'));assert.equal((await store())[P].hidden.hacksquat,1);assert.equal(await tx('#toast span'),'Hack squat hidden. Find it in Settings.');
await g.tap('#toast button');await wait(120);assert(await g.isVisible('#m-hacksquat'));assert.equal((await store())[P].hidden.hacksquat,undefined);
await list();assert.deepEqual(await names(),['Arc trainer','Ski machine','Smith machine squat']);assert.match(await tx('#hidsay'),/^Tap Show/);
await g.tap('#hid [data-a=show][data-m=arc]');await wait(120);assert.deepEqual(await names(),['Ski machine','Smith machine squat']);assert.equal(await tx('#hidsay'),'Arc trainer is back in your log. 2 still hidden.');assert.equal((await store())[P].lb,180,'the rest is untouched');await shut();assert.equal(await row('hid'),'2');await tab('log');assert(await g.isVisible('#m-arc'));
await wait(400);await g.evaluate(()=>{document.querySelector('#m-rower .hide').click();document.querySelector('#m-airbike .hide').click()});await wait(100);assert(!await g.isVisible('#m-rower'));assert(await g.isVisible('#m-airbike'),'a double tap does not hide two');
const was=(await store())[P].hidden;assert.equal(Object.keys(was).length,3);await list();assert.match(await tx('#hidsay'),/^Tap Show/);await g.tap('#all');await wait(370);assert(!await g.isVisible('dialog[open]'));assert.deepEqual((await store())[P].hidden,{});assert.equal(await row('hid'),'None');await tab('log');assert.equal(await g.locator('.m:visible').count(),44);
await g.tap('#toast button');await wait(120);assert.deepEqual((await store())[P].hidden,was,'undo hides the same ones again');await list();await g.tap('#hid [data-a=show]');await g.tap('#hid [data-a=show]');assert(!await g.isVisible('#all'),'one left: no need for all of them');await g.tap('#hid [data-a=show]');await wait(400);assert(!await g.isVisible('dialog[open]'),'closes after the last one');assert.match(await tx('#toast span'),/is back in your log/);
await list();assert.match(await tx('#hidsay'),/None right now/);assert(!await g.isVisible('#all'))});

t('filters, and a group with everything hidden',{store:{[P]:{lb:180,sex:'',exp:0,hidden:{crunch:1,rotation:1,chair:1}}}},async({g,shut})=>{
assert(!await g.isVisible('section[data-g=core]'));assert(!await g.isVisible('.gone'));await g.tap('#nav [data-g=back]');assert.equal(await g.locator('.m:visible').count(),7);assert.equal(await g.locator('#list section:visible').count(),1);
await g.tap('#nav [data-g=core]');assert.equal(await g.locator('.m:visible').count(),0);await g.tap('.gone button');assert.equal(await g.locator('#hid li:visible').count(),3);await g.tap('#hid .show[data-m=chair]');await shut();assert.equal(await g.locator('.m:visible').count(),1);
await g.tap('.tabs [data-t=log]');await g.tap('#nav [data-g=all]');assert.equal(await g.locator('.m:visible').count(),42)});

t('change, delete, undo',{store:seed()},async({g,tx,store,wait,type,save,saying,wheels,shut})=>{
const old=(await store())[day(0)].e,id=old.find(e=>e.m==='legpress').id,again=async()=>{await wait(380);await g.tap(`.plate[data-id=${id}]`)};
assert.equal(await g.locator('.plate').count(),1,'folded');await g.tap('#log [data-a=more]');assert.equal(await g.locator('.plate').count(),4);await g.tap(`.plate[data-id=${id}]`);assert.deepEqual(await wheels(),['180','3','10']);assert.equal(await tx('#dial .sub'),'Logged today: 180 lb, 3 × 10');assert.equal(await tx('#dial .cta'),'Save');
await type(200,4,8);assert.match(await tx('#dial .out'),/cal/);await save();await wait(150);
let e=(await store())[day(0)].e;assert.deepEqual(e.map(x=>x.id),old.map(x=>x.id),'same order, no copies');assert.deepEqual(e.find(x=>x.id===id).v,[200,4,8]);assert.match(await tx('#toast'),/changed/);
await wait(300);await g.tap('#toast button');await wait(150);assert.deepEqual((await store())[day(0)].e.find(x=>x.id===id),old.find(x=>x.id===id),'undone exactly');
await again();await g.tap('#dial [data-a=del]');await wait(150);assert.equal((await store())[day(0)].e.length,old.length-1);
await wait(300);await g.tap('#toast button');await wait(150);e=(await store())[day(0)].e;assert.deepEqual(e.map(x=>x.id),old.map(x=>x.id),'back in its place');
const n=(await g.evaluate(()=>window.__T.log)).length;await again();await save();await wait(150);assert(!await g.isVisible('#dial'));assert.equal((await g.evaluate(()=>window.__T.log)).length,n,'Save with nothing changed writes nothing');
await again();await type('');await save();assert.equal(await saying(),'Put in the pounds.');await type(300);await shut();assert.deepEqual((await store())[day(0)].e,old,'closing leaves it as it was');await again();assert.deepEqual(await wheels(),['180','3','10'])});

t('log to another day, plainly marked',{store:seed()},async({g,tx,store,wait,add})=>{
assert(!await g.isVisible('#past'));await g.tap('#prev');assert.equal(await tx('#day'),'Yesterday');assert.match(await tx('#log'),/Nothing logged yesterday/);assert.match(await tx('#past'),/^Yesterday/);
await add('curl');await wait(150);assert.equal((await store())[day(1)].e[0].m,'curl');assert.match(await tx('#log h2'),/Logged yesterday/);assert.match(await tx('#toast'),/Yesterday: /);assert.match(await tx('#m-curl .out'),/^Yesterday: 3 sets/);
await g.tap(`.day[data-d="${back(4)}"]`);assert.match(await tx('#log h2'),/Logged on/);assert.equal(await tx('#date'),'4 days ago');await g.tap('#log [data-a=more]');assert.equal(await g.locator('.plate').count(),5-0);
for(let i=0;i<4;i++)await g.tap('#prev');assert.equal(await g.locator('.day[aria-pressed=true]').getAttribute('data-d'),back(8));
await g.tap('#past');assert.equal(await tx('#day'),'Today');assert(await g.isDisabled('#next'));assert(!await g.isVisible('#past'))});

t('offline: kept on the phone, survives closing the app, saved once when back',{store:seed()},async({g,tx,store,q,wait,set,add,reopen})=>{
const n=(await store())[day(0)].e.length;await set({offline:true});await add('curl');await wait(200);
assert.match(await tx('#note'),/aren’t saved to your account yet/);assert.equal((await q()).length,1);assert.match(await tx('.plate'),/Biceps curl/);
await g.context().addInitScript('window.__T.offline=true');await reopen();await wait(400);assert.match(await tx('.plate'),/Biceps curl/,'still there after reopening');assert.equal((await store())[day(0)].e.length,n);
await set({offline:false});await g.evaluate(()=>dispatchEvent(new Event('online')));await wait(700);
const e=(await store())[day(0)].e;assert.equal(e.length,n+1);assert.equal(e.filter(x=>x.m==='curl').length,1);assert.equal((await q()).length,0);assert(!await g.isVisible('#note'))});

t('offline: weight, then theme, then sex: none of them is lost',{store:ME},async({g,store,q,wait,set,tab,type,save,paint,choose})=>{
await set({offline:true});await tab('set');await g.tap('.opt[data-a=weigh]');await type('200');await save();await wait(370);await paint('skin','blue');await choose('sex','f');await choose('mode','dark');
assert.deepEqual(await q(),[{p:{lb:200,theme:'blue',sex:'f',mode:'dark'}}]);await set({offline:false});await g.evaluate(()=>dispatchEvent(new Event('online')));await wait(500);
assert.deepEqual((await store())[P],{lb:200,sex:'f',exp:0,hidden:{},theme:'blue',mode:'dark'})});

t('adding before the saved log has loaded never overwrites it',{store:seed(),cfg:{cacheFirst:true,delay:600}},async({g,store,wait,fill,add})=>{
const before=(await store())[day(0)].e.map(x=>x.id);await fill('curl',45);await add('curl');await wait(2600);const e=(await store())[day(0)].e;assert.equal(e.length,before.length+1);assert(before.every(id=>e.some(x=>x.id===id)))});

t('opened before the log loads: last numbers arrive, typed ones stay',{store:seed(),cfg:{delay:900}},async({g,wait,vals,fill})=>{
assert.equal((await vals('chestpress'))[0],'');await fill('row',55);await wait(1900);assert.equal((await vals('chestpress'))[0],'90');assert.equal((await vals('row'))[0],'55')});

t('slow connection says so after ten seconds, then recovers',{store:seed(),cfg:{never:true}},async({g,tx,wait,set,tab})=>{
assert.equal(await tx('#cal'),'–','no false zero while loading');assert(!await g.isVisible('#ask'),'does not ask returning people for their weight');await tab('tot');assert.equal(await tx('#tk'),'–');assert.equal(await g.locator('.blank').count(),0);await wait(10200);assert.match(await tx('#note'),/Still connecting/);
await set({never:false});await wait(500);assert(!await g.isVisible('#note'));assert.notEqual(await tx('#tk'),'0')});

t('connection lost for good',{store:seed()},async({g,tx,wait,q,set,add})=>{await set({fail:'revoked'});await g.evaluate(()=>window.__T.kill.forEach(f=>f()));assert.match(await tx('#note'),/Lost the connection/);await add('curl');await wait(200);assert.equal((await q()).length,1,'kept')});

t('an entry saved before the log has finished loading clears the notice',{store:seed(),cfg:{listenDelay:1800,fail:'unavailable'}},async({g,tx,q,wait,set,fill,add})=>{
await fill('curl',45);await add('curl');await wait(250);assert.match(await tx('#note'),/aren’t saved to your account yet/);
await set({fail:null});await g.evaluate(()=>dispatchEvent(new Event('online')));await wait(350);assert.equal((await q()).length,0,'saved');await wait(1500);assert(!await g.isVisible('#note'),'the notice goes away')});

t('changed numbers on several machines survive the phone closing the app',{store:seed()},async({g,store,wait,fill,vals,add,out,reopen})=>{
const n=(await store())[day(0)].e.length;await fill('chestpress',95,null,9);await fill('stairs',12,null);await reopen();await wait(900);
assert.deepEqual(await vals('chestpress'),['95','3','9']);assert.deepEqual(await vals('stairs'),['12','60']);assert.match(await out('chestpress'),/^\d+ cal/);
await add('chestpress');await wait(150);const e=(await store())[day(0)].e;assert.equal(e.length,n+1);assert.deepEqual(e.at(-1).v,[95,3,9]);
await reopen();await wait(600);assert.deepEqual(await vals('stairs'),['12','60']);const o=await out('chestpress');assert.match(o,/^Today/,o+' '+JSON.stringify(await g.evaluate(k=>[window.__T.store[k],localStorage.getItem('gym-machine-log-draft'),localStorage.getItem('gym-machine-log-queue'),document.querySelectorAll('.plate').length,document.querySelector('#log').innerText],day(0))))});

t('drafts: too old, damaged, or from the version before this one',{store:seed()},async({g,wait,fill,vals,reopen})=>{
const K='gym-machine-log-draft',put=s=>g.evaluate(([k,s])=>localStorage.setItem(k,s),[K,s]);
await fill('chestpress',95);await g.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k));d.at-=2*36e5;localStorage.setItem(k,JSON.stringify(d))},K);await reopen();await wait(600);assert.equal((await vals('chestpress'))[0],'90','two hours old');
for(const s of['{"open":{"m":"nope"}}','{bad',JSON.stringify({at:Date.now(),on:back(0),v:{nope:['1'],legpress:['1','2'],row:'x'},open:{id:'a',m:'gone',v:[]}})]){await put(s);await reopen();await wait(600);assert.equal(await g.locator('.m').count(),44,s);assert.equal((await vals('legpress'))[0],'180')}
await put(JSON.stringify({at:Date.now(),on:back(0),sel:null,grp:'chest',open:{m:'chestpress',id:null,v:['97','3','8'],typed:true}}));await reopen();await wait(600);assert.deepEqual(await vals('chestpress'),['97','3','8']);assert.equal(await g.locator('#list section:visible').count(),1)});

t('a change to a logged exercise that was not saved survives too',{store:seed()},async({g,tx,store,wait,reopen,type,save,wheels})=>{
const old=(await store())[day(0)].e;await g.tap('.plate');await type('120');await reopen();await wait(900);
assert.equal(await tx('#dial .cta'),'Save');assert.deepEqual(await wheels(),['120','3','12']);assert.deepEqual(await g.evaluate(()=>[document.activeElement.id,getComputedStyle(document.activeElement).outlineStyle]),['d-name','none']);await reopen();await wait(900);assert.deepEqual(await wheels(),['120','3','12'],'twice in a row');
await save();await wait(150);const e=(await store())[day(0)].e;assert.deepEqual(e.map(x=>x.id),old.map(x=>x.id));assert.deepEqual(e.at(-1).v,[120,3,12]);await reopen();await wait(700);assert(!await g.isVisible('#dial'),'not again once saved')});

t('changes still waiting from the version before this one are saved',{store:ME},async({g,store,wait,reopen})=>{
await g.evaluate(d=>localStorage.setItem('gym-machine-log-queue',JSON.stringify([{p:{lb:190,sex:'f',exp:1}},{h:'arc',on:1},{d,id:'old1',e:{id:'old1',m:'curl',v:[40,3,10],t:5,p:{lb:190,sex:'f',exp:1}}}])),back(0));await reopen();await wait(600);
const s=await store();assert.deepEqual(s[P],{lb:190,sex:'f',exp:1,hidden:{arc:1}});assert.equal(s[day(0)].e[0].id,'old1')});

t('no account storage: works on the device alone, settings too',{cfg:{noDb:true}},async({g,tx,wait,fill,add,tab,v,reopen,paint})=>{assert.match(await tx('#note'),/this device only/);await fill('legpress',150);await add('legpress');await tab('set');await paint('skin','green');const f=await v('--field');await wait(100);await reopen();await wait(400);assert.match(await tx('.plate'),/Leg press/);assert.equal(await v('--field'),f)});

t('opened as a plain file',{mocked:false},async({g,tx})=>{assert.match(await tx('#note'),/this device only/);assert.equal(await g.locator('.m').count(),44)});

t('an update of the page keeps changed numbers, the tab and the period',{store:seed()},async({g,wait,fill,vals,tab,tx,republish,type,wheels,shut})=>{
await g.tap('#nav [data-g=legs]');await fill('legpress',215,5,6);await republish();await wait(700);assert.deepEqual(await vals('legpress'),['215','5','6']);assert.equal(await g.locator('#list section:visible').count(),1);
await g.tap('.plate');await type('999');await republish();await wait(700);assert.deepEqual(await wheels(),['999','3','12']);await shut();
await tab('tot');await g.tap('[data-p=month]');await g.tap('[data-by=sets]');await republish();await wait(700);assert(await g.isVisible('#t-tot'));assert.equal(await g.getAttribute('[data-p=month]','aria-pressed'),'true');assert.equal(await g.getAttribute('[data-by=sets]','aria-pressed'),'true')});

t('an update from the version where Hidden was a tab of its own, left open on it',{store:seed()},async({g,row,reopen})=>{await g.evaluate(()=>localStorage.setItem('hot',JSON.stringify({tab:'hid',km:1,v:{}})));await reopen();await g.waitForTimeout(300);assert(await g.isVisible('#t-set'));assert.equal(await g.locator('.tabs [aria-current]').innerText(),'Settings');assert.equal(await row('hid'),'3')});

t('an update from the version before this one, with a machine open',{store:seed()},async({g,wait,vals,reopen})=>{
await g.evaluate(()=>{localStorage.setItem('hot',JSON.stringify({sel:null,grp:'legs',open:{m:'legext',id:null,v:['77','4','9'],typed:true},you:{lb:'1',sex:'',exp:'0'},more:true}))});await reopen();await wait(800);assert.deepEqual(await vals('legext'),['77','4','9']);assert.equal(await g.locator('.plate').count(),4)});

t('damaged saved data is skipped, not shown and not erased',{store:{[P]:{lb:'<b>x',sex:'q',exp:9,hidden:{nope:1},theme:'"><img src=x>',mode:7,tint:'red;}'},[day(0)]:{date:back(0),e:[{id:'a',m:'legpress',v:['<img src=x onerror=alert(1)>',3,10],t:1},{id:'"><i>',m:'legpress',v:[1,1,1],t:2},{id:'c',m:'gone',v:[1],t:3},{id:'ok',m:'curl',v:[40,3,10],t:4}]}}},async({g,store,wait,add,tab,v})=>{
assert.equal(await g.locator('.plate').count(),1);assert.equal(await g.locator('img:not(.pages img)').count(),0);assert.equal(await v('--field'),'#4c9dff');for(const k of['tot','set','log'])await tab(k);await add('curl');await wait(150);assert.equal((await store())[day(0)].e.length,5)});

t('two entries on one phone and one from another device meet',{store:seed()},async({g,store,wait,fill,add})=>{
await g.evaluate(k=>{const T=window.__T;const d=JSON.parse(JSON.stringify(T.store[k]));d.e.push({id:'other',m:'row',v:[90,3,10],t:Date.now()});T.store[k]=d;T.fire()},day(0));await wait(60);
await add('curl');await add('crunch');await wait(400);const ms=(await store())[day(0)].e.map(x=>x.m);assert(['row','curl','crunch','treadmill'].every(m=>ms.includes(m)),ms.join())});

t('an update arriving while typing leaves the box alone',{store:seed()},async({g,wait,box,type})=>{await g.tap(box('row',0));await type('12');await g.evaluate(()=>window.__T.fire());await wait(60);assert.equal(await g.inputValue('.boxes input'),'12');assert.equal(await g.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Pounds')});

t('left open past midnight, it logs to the new day',{store:ME},async({g,store,wait,fill,add})=>{
await g.evaluate(()=>{const R=Date,off=864e5;window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}}});
await fill('curl',40);await add('curl');await wait(150);const ks=Object.keys(await store()).filter(k=>k.includes('days'));const d=new Date(Date.now()+864e5);assert.equal(ks.length,1);assert(ks[0].endsWith(`-${String(d.getDate()).padStart(2,'0')}`),ks[0])});

t('adding keeps your place in the list, at the top and further down',{store:seed()},async({g,wait,add,fill})=>{const y=m=>g.locator('#m-'+m).boundingBox().then(b=>b.y);
for(const m of['pulldown','curl','elliptical']){await g.locator('#m-'+m).evaluate(e=>e.scrollIntoView({block:'center'}));await wait(60);const y0=await y(m);await add(m);await wait(350);const y1=await y(m);assert(Math.abs(y0-y1)<2,`${m} ${y0} -> ${y1}`)}
await g.locator('#m-bike').evaluate(e=>e.scrollIntoView({block:'center'}));const a=await y('bike');await g.evaluate(k=>{const T=window.__T,d=JSON.parse(JSON.stringify(T.store[k]));d.e=d.e.slice(0,1);T.store[k]=d;T.fire()},day(0));await wait(80);assert(Math.abs(await y('bike')-a)<2,'a change from another device does not move the list')});

t('statistics: week, month and year add up, with reps, minutes and distance for each exercise',{store:year()},async({g,tx,tab,wait})=>{
await tab('tot');
const sum=await g.evaluate(()=>{const T=window.__T.store,days=Object.values(T).filter(d=>d.e).map(d=>({...d,e:d.e.map(e=>e.m==='treadmill'&&!e.km?{...e,v:[e.v[0],e.v[1],e.v[2]*1.609344]}:e)})),now=new Date(),f=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const mon=new Date(now);mon.setDate(now.getDate()-(now.getDay()+6)%7);const from={week:f(mon),month:f(now).slice(0,8)+'01',year:f(now).slice(0,5)+'01-01'},r={};
for(const p in from){const o=r[p]={k:0,g:0,sets:0,days:0,m:{}};for(const d of days)if(d.date>=from[p]){o.days++;const t=tally(d.e,person({lb:180,sex:'m',exp:0}));o.k+=t.k;o.g+=t.g;for(const e of d.e){const m=BY[e.m],x=o.m[m.n]||=[0,0,0,0,0,m.f.join(' ')];x[0]+=m.calc?e.v[0]:e.v[1]*e.v[2];x[1]+=t.by[e.id].k;x[2]++;x[3]+=m.calc?0:e.v[1];x[4]+=m.calc&&/km|m|fl/.test(m.f[m.f.length-1])&&m.f.at(-1)!=='lvl'?e.v.at(-1):0;if(!m.calc)o.sets+=e.v[1]}}}return r});
for(const p of['week','month','year']){await g.tap(`[data-p=${p}]`);const o=sum[p];assert.equal(num(await tx('#tk')),Math.round(o.k),p+' calories');assert.equal(num(await tx('#ts')),o.sets,p+' sets');
const w=await tx('#tg');assert(Math.abs(num(w)*(w.includes('lb')?453.592:1)-o.g)<(w.includes('lb')?25:.6),`${p} muscle ${w} ${o.g}`);assert.match(await tx('#was'),new RegExp(`^Trained on ${o.days} day`));
const rows=await g.locator('#tot tbody tr').evaluateAll(a=>a.map(r=>[r.querySelector('th').firstChild.textContent,...[...r.querySelectorAll('td')].map(x=>x.textContent),r.querySelector('small').textContent]));assert.deepEqual(rows.map(r=>r[0]).sort(),Object.keys(o.m).sort(),p+': every exercise done at least once, and no other');
assert.deepEqual(await g.locator('#tot thead').allInnerTexts().then(a=>a.map(x=>x.split(/\s+/)[1])),['Reps','Min']);
for(const[n,q,k,,small]of rows){const x=o.m[n],f=x[5].split(' '),times=x[2]===1?'once':x[2]+' times';assert.equal(num(q),x[0],n);assert.equal(num(k),Math.round(x[1]),n);
if(f.includes('sets'))assert.equal(small,`${x[3].toLocaleString('en-US')} sets, ${times}`,n);else if(f.includes('km'))assert(Math.abs(parseFloat(small)-x[4])<.06&&small.endsWith(`km, ${times}`),n+' '+small+' '+x[4]);else if(f.includes('m'))assert.equal(small,(x[4]<1e4?x[4].toLocaleString('en-US')+' m':+(x[4]/1000).toFixed(1)+' km')+', '+times,n);else assert.equal(small,times[0].toUpperCase()+times.slice(1),n)}
const n=await g.locator('.b').count();assert.equal(n,p==='week'?7:p==='year'?12:new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate());
for(const by of['k','g','sets']){await g.tap(`[data-by=${by}]`);const h=await g.locator('.b i').evaluateAll(a=>a.map(i=>parseFloat(i.style.height)));assert(h.length&&h.every(x=>x>0&&x<=100.01),p+by+h);assert(Math.max(...h)>45,'uses the height')}}});

t('statistics: reps per side, floors, and what is left out on a narrow phone',{store:{...ME,[day(0)]:{date:back(0),e:[['rotation',70,3,12],['stairs',15,60],['stairs',10,1],['ski',10,2400]].map(([m,...v],i)=>({id:'s'+i,m,v,t:i}))}}},async({g,tab})=>{await tab('tot');const see=()=>g.locator('#tot tbody tr').evaluateAll(a=>a.map(r=>[r.querySelector('th').firstChild.textContent,r.querySelector('td').innerText,r.querySelector('small').innerText]));
assert.deepEqual(await see(),[['Torso rotation','36','3 sets per side, once'],['Stair climber','25','61 floors, 2 times'],['Ski machine','10','2,400 m, once']]);await g.setViewportSize({width:320,height:600});assert.deepEqual((await see()).map(x=>x[2]),['3 sets per side','61 floors','2,400 m'])});

t('statistics: earlier periods, picking a bar, opening the day',{store:year()},async({g,tx,tab,wait})=>{
await tab('tot');assert.equal(await tx('#per'),'This week');assert(await g.isDisabled('#newer'));await g.tap('#older');assert.equal(await tx('#per'),'Last week');assert.match(await tx('#was'),/The week before/);await g.tap('#older');assert.match(await tx('#per'),/^\w+ \d+ to /);
await g.tap('#newer');await g.tap('#newer');assert.equal(await tx('#per'),'This week');assert(await g.isDisabled('#newer'));
await g.tap('[data-p=month]');const k=back(0).slice(0,8)+'01'<=back(4)?back(4):back(0);assert.match(await tx('#pick'),/^Most in a day/);await g.locator('.plot').evaluate(e=>e.scrollIntoView({block:'center'}));await wait(60);const bx=await g.locator(`.b[data-k="${k}"]`).boundingBox();await g.touchscreen.tap(bx.x+bx.width/2,bx.y+40);await wait(60);
assert.equal(await g.locator('.b[aria-pressed=true]').getAttribute('data-k'),k,'an empty spot above a bar counts');const cal=(await tx('#pick b'));await g.tap('#pick button');assert(await g.isVisible('#t-log'));assert.equal(num(await tx('#cal')),num(cal));
await tab('tot');await g.tap('[data-p=year]');await g.tap('.b[data-k$="-06"]');assert.match(await tx('#pick'),/^June: /);const c2=await tx('#pick b');await g.tap('#pick button');assert.equal(await tx('#per'),'June');assert.equal(num(await tx('#tk')),num(c2));
for(let i=0;i<20&&!await g.isDisabled('#older');i++)await g.tap('#older');assert(await g.isDisabled('#older'),'stops at the first month with anything in it')});

t('statistics: nothing yet, and a week of cardio only',{store:ME},async({g,tx,tab,fill,add,wait})=>{
await tab('tot');assert.match(await tx('.blank'),/Nothing logged this week/);assert(await g.isDisabled('#older'));await g.tap('.blank button');await fill('bike',30,8);await add('bike');await wait(120);await tab('tot');
assert.equal(await tx('#ts'),'0');assert.equal(await g.locator('table').count(),1);assert.match(await tx('table'),/Min/);await g.tap('[data-by=sets]');assert.equal(await tx('#pick'),'No sets logged here.')});

t('themes: applied at once, kept in the account, right from the first paint next time',{store:ME},async({g,store,tab,wait,v,reopen,paint,choose,row})=>{
const c0=await v('--field');await tab('set');assert(await g.isChecked('#skin-blue'));assert.equal(await row('skin'),'Blue');await paint('skin','teal');const c1=await v('--field');assert.notEqual(c1,c0);await wait(120);assert.equal((await store())[P].theme,'teal');assert.equal((await store())[P].lb,180);assert.equal(await row('skin'),'Teal');assert(await g.isVisible('#p-skin'),'stays open to try others');
const bg=await v('--bg');assert.equal(await row('mode'),'Match phone');await choose('mode','dark');assert(!await g.isVisible('#menu'),'a short list closes itself');assert.equal(await row('mode'),'Dark');assert.notEqual(await v('--bg'),bg);assert.equal(await g.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'dark');const c2=await v('--field');
await g.context().addInitScript(()=>{window.__first=null;new MutationObserver((_,o)=>{if(document.body){window.__first=document.documentElement.style.getPropertyValue('--field');o.disconnect()}}).observe(document,{childList:true,subtree:true})});await reopen();assert.equal(await g.evaluate(()=>window.__first),c2,'no flash of the old colours');await wait(500);assert.equal(await v('--field'),c2);
await g.evaluate(()=>localStorage.removeItem('gym-machine-log-look'));await reopen();await wait(500);assert.equal(await v('--field'),c2,'follows the account to a new phone')});

t('match phone follows the phone and the app around it',{store:ME},async({g,v,wait})=>{
const light=await v('--bg');await g.emulateMedia({colorScheme:'dark'});await wait(50);const dark=await v('--bg');assert.notEqual(dark,light);await g.evaluate(()=>document.documentElement.dataset.theme='light');await wait(50);assert.equal(await v('--bg'),light,'the app around it wins over the phone');await g.evaluate(()=>delete document.documentElement.dataset.theme);await wait(50);assert.equal(await v('--bg'),dark)});

t('your own colour',{store:ME},async({g,store,tab,wait,v,paint,row})=>{
await tab('set');await paint('skin','purple');assert(!await g.isVisible('#own'));await wait(60);await paint('skin','own');await wait(120);assert.equal(await row('skin'),'Your own');assert(await g.isVisible('#own'));assert.equal((await store())[P].theme,'own');assert.equal((await store())[P].tint,'#a585ff','starts from the theme you had');
await g.evaluate(()=>{const i=document.querySelector('#tint');for(const c of['#112233','#0a7a5a']){i.value=c;i.dispatchEvent(new Event('input',{bubbles:true}))}});const f=await v('--field');await wait(600);assert.equal((await store())[P].tint,'#0a7a5a');assert.equal(await v('--field'),f);
const n=await g.evaluate(()=>window.__T.log.filter(l=>l[2]?.tint==='#112233').length);assert.equal(n,0,'not saved for every colour passed over')});

t('muscle close-up: inner and outer thighs, in words and picture',{store:seed()},async({g,tx,wait,shut})=>{
for(const[m,h,w]of[['inner','Inner thigh machine',/Inner thighs\. The adductors\. They squeeze your legs together/],['outer','Outer thigh machine',/Outer thighs\. The abductors.*push your legs apart/]]){await g.tap(`#m-${m} .pic`);await wait(260);assert.equal(await tx('#sheet h2'),h);assert.match(await tx('#sheet .facts'),w);assert.match(await tx('#sheet .facts'),/Not logged yet/);assert.equal(await g.locator('#sheet figure').count(),2);await shut();assert(!await g.isVisible('#sheet'))}
await g.tap('#m-row .pic');assert.match(await tx('#sheet .facts'),/Does most of the work[\s\S]*Upper back[\s\S]*Lats[\s\S]*Helps[\s\S]*Biceps[\s\S]*Rear shoulders[\s\S]*Last done on .*100 lb, 3 × 10/);await g.keyboard.press('Escape');assert(!await g.isVisible('#sheet'));
await g.tap('#m-row .pic');await wait(260);await g.touchscreen.tap(190,20);assert(!await g.isVisible('#sheet'),'a tap beside it closes it')});

t('the figure follows the sex setting',{store:ME},async({g,tab,choose})=>{const u=()=>g.locator('#m-legext use').getAttribute('href');assert.equal(await u(),'#mf');await tab('set');await choose('sex','f');await tab('log');assert.equal(await u(),'#ff');assert.equal(await g.locator('#t-log .map use').first().getAttribute('href'),'#ff')});

t('each tab keeps its place; tapping the tab again goes to the top',{store:year()},async({g,tab,wait})=>{const y=()=>g.evaluate(()=>scrollY);await g.evaluate(()=>scrollTo(0,1500));await tab('tot');assert.equal(await y(),0);await g.evaluate(()=>scrollTo(0,300));await tab('log');assert(Math.abs(await y()-1500)<2,'log '+await y());await tab('tot');assert(Math.abs(await y()-300)<2);await tab('tot');await wait(700);assert.equal(await y(),0)});

t('no sideways scroll and nothing cut off, on every tab and at any width',{store:year()},async({g})=>{for(const w of[320,360,375,390,430,700,1200]){await g.setViewportSize({width:w,height:760});
for(const k of['log','tot','set']){await g.evaluate(k=>document.querySelector(`.tabs [data-t=${k}]`).click(),k);for(const p of k==='tot'?['week','month','year']:['']){if(p)await g.evaluate(p=>document.querySelector(`[data-p=${p}]`).click(),p);
const o=await g.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert(o<=0,w+' '+k+' over by '+o);
const c=await g.evaluate(()=>[...document.querySelectorAll('button,label,h1,h2,h3,.box span,.n,.out,td,th,.top')].filter(e=>e.offsetParent&&!e.closest('#nav,.b,.pic')&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.className+':'+e.textContent.slice(0,30)));assert(!c.length,`cut off at ${w} on ${k} ${p}: ${c}`)}}}});

t('the sheets fit any phone: nothing cut off, and Add or Save always in view',{store:year()},async({g,wait})=>{await g.evaluate(LATER);for(const[w,h]of[[320,568],[360,640],[375,553],[390,664],[430,932],[667,375],[1200,800]]){await g.setViewportSize({width:w,height:h});
const look=async(k,cta)=>{const r=await g.evaluate(()=>{const d=document.querySelector('dialog[open]'),q=d.getBoundingClientRect(),b=d.querySelector('.cta')?.getBoundingClientRect();return{side:d.scrollWidth-d.clientWidth,left:q.left,right:innerWidth-q.right,top:q.top,low:innerHeight-q.bottom,cta:b&&[b.top,innerHeight-b.bottom],cut:[...d.querySelectorAll('button,label,h2,h3,p,span,.wheel b,li')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.className+':'+e.textContent.slice(0,30)).slice(0,5)}});
assert(r.side<=0&&r.left>=0&&r.right>=0&&r.top>=-1&&r.low>=-1,`${w}x${h} ${k} ${JSON.stringify(r)}`);assert(!r.cut.length,`cut off at ${w}x${h} in ${k}: ${r.cut}`);if(cta)assert(r.cta[0]>=0&&r.cta[1]>=0,`${w}x${h} ${k}: the button is in view ${r.cta}`)};
const js=async(s,k,cta)=>{await g.evaluate(s=>{document.querySelector('dialog[open]')?.querySelector('[data-a=shut]').click();__later();document.querySelector(s).click();document.getAnimations().forEach(a=>a.finish())},s);assert(await g.isVisible('dialog[open]'),k);await look(k,cta)};
await g.evaluate(()=>document.querySelector('.tabs [data-t=log]').click());for(const m of['treadmill','legpress','dips','rower','spinbike','chair'])await js(`#m-${m} .num`,m,true);await js('.plate','plate',true);await g.evaluate(()=>document.querySelector('[data-a=keys]').click());await look('typing',true);
await js('#m-row .pic','close-up');await g.evaluate(()=>{document.querySelector('dialog[open] [data-a=shut]').click();__later();document.querySelector('.tabs [data-t=set]').click()});for(const k of['skin','second','logo','mode','sex','exp','hid','how'])await js(`.opt[data-k=${k}]`,k);await js('.opt[data-a=weigh]','weight',true);await g.evaluate(()=>document.querySelector('dialog[open] [data-a=shut]').click());await wait(20)}});

t('numbers fit their boxes on the smallest phones',{store:{...ME,[day(1)]:{date:back(1),e:[['legpress',1022.5,12,100],['rower',120.5,12500],['treadmill',120,12.5,10.25],['bike',240,30],['chair',122.5,20,100]].map(([m,...v],i)=>({id:'w'+i,m,v,t:i,km:1}))}}},async({g})=>{for(const w of[320,360,390]){await g.setViewportSize({width:w,height:700});
const bad=await g.evaluate(()=>['legpress','rower','treadmill','bike','chair'].flatMap(m=>[...document.querySelectorAll(`#m-${m} .num`)]).filter(b=>{const r=document.createRange();r.selectNodeContents(b.firstChild);const s=getComputedStyle(b.firstChild);return r.getBoundingClientRect().width>b.firstChild.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)+1}).map(b=>b.getAttribute('aria-label')));assert(!bad.length,`at ${w}: ${bad}`)}});

t('things to tap are big enough',{store:seed()},async({g,tab,shut,wait})=>{const small=async k=>{const s=await g.evaluate(()=>{const d=document.querySelector('dialog[open]')||document;return[...d.querySelectorAll('button,.seg label,.skins label,input:not([type=radio]),.wheel')].filter(e=>e.offsetParent&&!e.matches('.b')).map(e=>[e.id||e.className||e.dataset.a||e.textContent.slice(0,14),e.getBoundingClientRect(),e.dataset.a==='step']).filter(([,r,st])=>r.height<43.5||r.width<(st?40:43.5)).map(([n,r])=>`${n} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`)});assert.deepEqual([...new Set(s)],[],k)};
await g.tap('.plate');await small('wheels');await g.tap('[data-a=keys]');await small('typing');for(const k of['log','tot','set']){await tab(k);await small(k)}
for(const k of['skin','second','logo','mode','sex','exp','hid','save','load','how']){await g.tap(`.opt[data-k=${k}]`);await small(k);await shut()}});
/* ---------- new in this version ---------- */
const jog=(v,x={})=>({id:'r',m:'treadmill',v,t:5,p:{lb:180,sex:'m',exp:0},...x});
t('runs logged in miles show in km, with the same calories, and are left alone in the account',{store:{...ME,[day(0)]:{date:back(0),e:[jog([30,2,3])]}}},async({g,tx,store,wait,vals,wheels,type,save})=>{
const s0=JSON.stringify(await store());assert.match(await tx('.plate .s'),/^30 min, 2% incline, 4\.83 km$/);assert.equal(await tx('#cal'),'473');assert.deepEqual(await vals('treadmill'),['30','2','4.83'],'last time, in km');
await g.tap('#m-treadmill .pic');assert.match(await tx('#sheet .facts'),/Last done today: 30 min, 2% incline, 4\.83 km/);await g.tap('dialog[open] .x');await wait(370);assert.equal(JSON.stringify(await store()),s0,'nothing rewritten');
await g.tap('.plate');assert.deepEqual(await wheels(),['30','2.0','4.83']);assert.match(await tx('#dial .out'),/^473 cal/);await type('31');await save();await wait(150);let e=(await store())[day(0)].e[0];assert.deepEqual([e.v,e.km,e.t],[[31,2,4.83],1,5],'saved in km once changed');
await wait(300);await g.tap('#toast button');await wait(150);e=(await store())[day(0)].e[0];assert.equal(e.km,1);assert(Math.abs(e.v[2]-3*1.609344)<1e-9,'undo gives back the exact distance');assert.equal(await tx('#cal'),'473');
await wait(300);await g.tap('.plate');await g.tap('#dial [data-a=del]');await wait(500);assert.equal((await store())[day(0)],undefined);await g.tap('#toast button');await wait(150);assert.equal(await tx('#cal'),'473');assert.match(await tx('.plate .s'),/4\.83 km/)});

t('a run in miles still waiting to be saved, or half typed, when the update arrives',{store:ME},async({g,tx,store,wait,vals,reopen,republish,fill,wheels})=>{
const put=(k,o)=>g.evaluate(([k,s])=>localStorage.setItem(k,s),[k,JSON.stringify(o)]);
await put('gym-machine-log-queue',[{d:back(0),id:'r',e:jog([30,2,3])}]);await reopen();await wait(600);assert.equal(await tx('#cal'),'473');assert.match(await tx('.plate .s'),/4\.83 km/);const e=(await store())[day(0)].e[0];assert.deepEqual([e.v,e.km],[[30,2,3],undefined],'saved as it was');
await put('gym-machine-log-draft',{at:Date.now(),on:back(0),sel:null,grp:'all',v:{treadmill:['40','1','3.5'],legpress:['215','3','8']},open:null});await reopen();await wait(600);assert.deepEqual(await vals('treadmill'),['40','1','5.63']);assert.deepEqual(await vals('legpress'),['215','3','8']);
await fill('treadmill',41);await reopen();await wait(600);assert.deepEqual(await vals('treadmill'),['41','1','5.63'],'converted once, not twice');await republish();await wait(700);assert.deepEqual(await vals('treadmill'),['41','1','5.63']);
await g.evaluate(()=>localStorage.removeItem('gym-machine-log-draft'));await put('hot',{tab:'log',sel:null,grp:'all',v:{treadmill:['20','','2']},open:{id:'r',m:'treadmill',v:['30','2','3.1'],typed:true},more:false,per:'week',ref:null,by:'k',bar:null});await reopen();await wait(800);
assert.deepEqual(await vals('treadmill'),['20','2','3.22'],'an open page of an older version; the empty one is as last time');assert.deepEqual(await wheels(),['30','2.0','4.99'])});

const weekdays=[['2026-12-21','a Monday'],['2026-12-23','a Wednesday'],['2026-12-27','a Sunday'],['2027-01-01','New Year’s Day'],['2027-03-14','the day the clocks change'],['2026-11-01','the day they change back']];
for(const[T,name]of weekdays)t('calendar on '+name,{store:ME,mocked:true},async({g,tx,wait,store,add,fill})=>{
await g.clock.setFixedTime(new Date(T+'T15:00:00'));await g.reload();await wait(500);const D=(s,n)=>{const[y,m,d]=s.split('-').map(Number),x=new Date(Date.UTC(y,m-1,d+n));return x.toISOString().slice(0,10)},wd=(new Date(T+'T00:00:00Z').getUTCDay()+6)%7,mon=D(T,-wd);
const cells=()=>g.locator('.day').evaluateAll(a=>a.filter(e=>e.closest('#week')).map(e=>{const r=e.getBoundingClientRect();return[e.dataset.d,Math.round(r.top),Math.round(r.left),e.disabled,e.getAttribute('aria-current')||'',e.getAttribute('aria-pressed'),e.textContent]}));let c=await cells();
assert.deepEqual(c.map(x=>x[0]),Array.from({length:14},(_,i)=>D(mon,i-7)),'last week, then this week');assert.deepEqual(await g.locator('#wd span').allInnerTexts(),['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);
assert(c.slice(0,7).every(x=>x[1]===c[0][1])&&c.slice(7).every(x=>x[1]===c[7][1]&&x[1]>c[0][1])&&c.slice(0,7).every((x,i)=>x[2]===c[i+7][2]),'two rows, lined up');
assert(c.every(x=>x[3]===(x[0]>T)),'days to come cannot be picked');assert.deepEqual(c.filter(x=>x[4]).map(x=>x[0]),[T]);assert.deepEqual(c.filter(x=>x[5]==='true').map(x=>x[0]),[T]);assert(c.every(x=>+x[6]===+x[0].slice(8)));assert.match(await g.locator(`.day[data-d="${T}"]`).getAttribute('aria-label'),new RegExp(['Sun','Mon','Tues','Wednes','Thurs','Fri','Satur'][(wd+1)%7]+'day, '));
const shows=async(first,sel,why)=>{const c=await cells();assert.equal(c[0][0],first,why);assert.deepEqual(c.filter(x=>x[5]==='true').map(x=>x[0]),[sel],why)};
for(let i=0;i<wd+7;i++)await g.tap('#prev');await shows(D(mon,-7),D(mon,-7),'back to last Monday: nothing moves');await g.tap('#prev');await shows(D(mon,-14),D(mon,-8),'one more: up by one week');
await g.tap(`.day[data-d="${D(mon,-3)}"]`);await shows(D(mon,-14),D(mon,-3),'a tap never moves the weeks');for(let i=0;i<2;i++)await g.tap('#next');await shows(D(mon,-14),D(mon,-1),'Sunday is still there');await g.tap('#next');await shows(D(mon,-7),mon,'Monday: down by one week');
for(let i=0;i<9;i++)await g.tap('#prev');await fill('curl',40);await add('curl');await wait(150);await shows(D(mon,-14),D(mon,-9),'adding does not move them');assert.deepEqual(await g.locator('#week .lit').evaluateAll(a=>a.map(e=>e.dataset.d)),[D(mon,-9)],'the day trained is coloured');await g.tap('#past');await shows(D(mon,-7),T,'back to today');assert.equal(await tx('#day'),'Today');assert(await g.isDisabled('#next'));await fill('crunch',40);await add('crunch');await wait(150);assert.deepEqual(await g.locator('#week .lit').evaluateAll(a=>a.map(e=>e.dataset.d)),[T]);
await g.tap('.tabs [data-t=tot]');assert.equal(await tx('#per'),'This week');assert.deepEqual(await g.locator('.b').evaluateAll(a=>a.map(e=>e.dataset.k)),Array.from({length:7},(_,i)=>D(mon,i)),'totals use the same weeks');assert.deepEqual(await g.locator('.b span').allInnerTexts(),['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])});

t('the calendar turns over with the week while left open',{store:ME},async({g,wait})=>{await g.clock.setFixedTime(new Date('2026-12-27T23:59:00'));await g.reload();await wait(500);const f=()=>g.locator('#week .day').first().getAttribute('data-d');assert.equal(await f(),'2026-12-14');await g.clock.setFixedTime(new Date('2026-12-28T00:01:00'));await g.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await wait(80);assert.equal(await f(),'2026-12-21');assert.equal(await g.locator('#week [aria-pressed=true]').getAttribute('data-d'),'2026-12-28')});

const lit=g=>g.evaluate(()=>{const s=e=>getComputedStyle(e);return{day:s(document.querySelector('#week .lit')).backgroundColor,muscle:document.querySelector('#t-log .map').style.getPropertyValue('--quad'),pin:s(document.documentElement).getPropertyValue('--pin').trim(),field:s(document.documentElement).getPropertyValue('--field').trim()}}),rgb=h=>`rgb(${[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')})`;
t('secondary colour: colours the days and the worked muscles, and is its own choice',{store:seed()},async({g,tx,tab,wait,store,paint,row})=>{
let c=await lit(g);assert.equal(c.pin,'#ffcc02','what goes with blue, the main colour to begin with');assert.equal(c.day,rgb(c.pin));assert.match(c.muscle,/var\(--pin\)/);
await tab('set');assert.equal(await row('second'),'Gold');await g.tap('.opt[data-k=second]');assert(await g.isChecked('#second-gold'));assert.match(await tx('#auto'),/Until you pick one/);assert.equal(await tx('#goes'),'Goes well with blue');assert.equal(await g.locator('[name=second]').count(),16);assert.equal(await g.locator('#best input').count(),5);assert.equal(await g.locator('[name=skin]').count(),15);
await paint('skin','gold');await wait(120);assert(await g.isChecked('#second-red'),'not chosen yet: follows the main colour');assert.equal(await row('second'),'Red');assert.equal((await store())[P].second,undefined);await paint('skin','orange');
await paint('second','navy');await wait(150);assert.equal((await store())[P].second,'navy');assert.equal((await store())[P].theme,'orange');assert.match(await tx('#auto'),/stays the same/);const field=(await lit(g)).field;assert.equal((await lit(g)).pin,'#14224f');
for(const k of['pink','gold','marble','lime']){await paint('skin',k);await wait(60);assert(await g.isChecked('#second-navy'),k);assert.equal((await lit(g)).pin,'#14224f',k+' keeps the second colour');assert.equal(await g.locator('#goes').textContent(),'Goes well with '+k);assert.equal(await row('second'),'Navy')}
const f2=(await lit(g)).field;assert.notEqual(f2,field);await paint('second','berry');await wait(120);assert.equal((await lit(g)).field,f2,'the main colour stays too');assert(await g.isChecked('#skin-lime'));await tab('log');c=await lit(g);assert.equal(c.day,rgb('#d81b72'));assert.equal((await store())[P].lb,180)});

t('secondary colour: tapping the one already marked keeps it',{store:ME},async({g,tx,tab,wait,store,paint})=>{await tab('set');await paint('second','gold');await wait(150);assert.equal((await store())[P].second,'gold');await paint('skin','gold');await wait(100);assert(await g.isChecked('#second-gold'));assert.match(await g.locator('#auto').textContent(),/stays the same/)});

t('secondary colour: your own, kept in the account and right from the first paint',{store:ME},async({g,tab,wait,store,v,reopen,paint,row})=>{
await tab('set');await g.tap('.opt[data-k=second]');assert(!await g.isVisible('#own2'));await paint('second','own');await wait(120);assert.equal(await row('second'),'Your own');assert(await g.isVisible('#own2'));assert.deepEqual([(await store())[P].second,(await store())[P].tint2],['own','#ffcc02'],'starts from the one you had');
await g.evaluate(()=>{const i=document.querySelector('#tint2');for(const c of['#112233','#00e5ff']){i.value=c;i.dispatchEvent(new Event('input',{bubbles:true}))}});const f=await v('--pin');assert.equal(f,'#00e5ff');await wait(600);assert.equal((await store())[P].tint2,'#00e5ff');assert.equal(await g.evaluate(()=>window.__T.log.filter(l=>l[2]?.tint2==='#112233').length),0,'not saved for every colour passed over');
await g.context().addInitScript(()=>{window.__first=null;new MutationObserver((_,o)=>{if(document.body){window.__first=document.documentElement.style.getPropertyValue('--pin');o.disconnect()}}).observe(document,{childList:true,subtree:true})});await reopen();assert.equal(await g.evaluate(()=>window.__first),f,'no flash of the old colour');await wait(500);assert.equal(await v('--pin'),f);await tab('set');await g.tap('.opt[data-k=second]');assert(await g.isChecked('#second-own'));assert(await g.isVisible('#own2'));
await g.evaluate(()=>localStorage.removeItem('gym-machine-log-look'));await reopen();await wait(500);assert.equal(await v('--pin'),f,'follows the account to a new phone')});

t('damaged colour settings fall back quietly',{store:{[P]:{lb:180,hidden:{},theme:'toString',second:'constructor',tint2:'red;}'},[day(0)]:{date:back(0),e:[jog([30,2,3])]}}},async({g,tab,v})=>{assert.equal(await v('--field'),'#4c9dff');assert.equal(await v('--pin'),'#ffcc02');await tab('set');assert(await g.isChecked('#second-gold'));assert(await g.isChecked('#skin-blue'))});

t('settings: the preview shows the chosen colours and stays in view while choosing',{store:ME},async({g,tab,wait,v,paint,shut})=>{await tab('set');for(const[k,x]of[['skin','lime'],['second','white'],['skin','navy']]){await paint(k,x);await g.locator(`#p-${k}`).evaluate(e=>e.scrollTop=1e4);await wait(260);
const r=await g.evaluate(()=>{const d=document.querySelector('dialog[open]').getBoundingClientRect(),t=document.querySelector('#try>div'),q=t.getBoundingClientRect(),l=getComputedStyle(t.querySelector('.lit')).backgroundColor;return{top:q.top-d.top,h:q.height,bg:getComputedStyle(t).backgroundColor,l,n:document.querySelectorAll('#try').length}});
assert.equal(r.n,1);assert(r.top>=50&&r.top<=66&&r.h<130,JSON.stringify(r));assert.equal(r.bg,rgb(await v('--field')));assert.equal(r.l,rgb(await v('--pin')))}});

t('the name',{store:ME},async({g,tab,tx})=>{assert.equal(await g.title(),'Muscle Museum');await tab('set');assert.match(await tx('footer'),/Muscle Museum/)});

/* defaults and the last save */
const W3=['100','2','15'],mem=g=>g.evaluate(()=>JSON.parse(localStorage.getItem('gym-machine-log-last'))),lastOf=(g,m)=>g.locator(`#m-${m} .last`).evaluate(e=>e.textContent);
t('defaults: 100 lb, 2 sets, 15 reps on every weight machine, one tap to add',{store:ME},async({g,store,wait,vals,add,out,ready,tx})=>{
const all=await g.evaluate(()=>[...document.querySelectorAll('.m')].map(e=>[e.id.slice(2),e.closest('section').dataset.g,[...e.querySelectorAll('.num b')].map(b=>b.textContent==='–'?'':b.textContent),e.querySelector('.add').classList.contains('ready'),e.querySelector('.last').textContent]));
const w=all.filter(x=>x[1]!=='cardio'),c=all.filter(x=>x[1]==='cardio');assert.equal(w.length,34);assert.equal(c.length,10);
for(const[id,,v,go,last]of w){assert.deepEqual(v,id==='chair'?['0','2','15']:W3,id);assert(go,id+' is ready to add');assert.equal(last,'',id)}
for(const[id,,v,go]of c){assert.deepEqual(v,id==='treadmill'?['','0','']:['',''],id);assert(!go,id)}
assert.equal(await tx('#m-kickback .box:nth-child(3) span'),'per side');await add('hacksquat');await wait(150);assert.deepEqual((await store())[day(0)].e.map(e=>[e.m,e.v]),[['hacksquat',[100,2,15]]]);assert.equal(await lastOf(g,'hacksquat'),'Last save: today');assert.match(await out('hacksquat'),/^Today: 2 sets/)});

t('last save: kept for each exercise on its own, and there again after closing the app',{store:ME},async({g,store,wait,vals,fill,add,reopen})=>{
await fill('legpress',185,4,8);await add('legpress');await fill('rower',18,3900);await add('rower');await fill('curl',42.5);await add('curl');await fill('dips',60,3,6);await add('dips');await wait(200);
const see=async()=>{assert.deepEqual(await vals('legpress'),['185','4','8']);assert.deepEqual(await vals('rower'),['18','3900']);assert.deepEqual(await vals('curl'),['42.5','2','15']);assert.deepEqual(await vals('dips'),['60','3','6']);assert.deepEqual(await vals('legext'),W3);for(const m of['legpress','rower','curl','dips'])assert.equal(await lastOf(g,m),'Last save: today');assert.equal(await lastOf(g,'legext'),'')};
await see();await reopen();await wait(500);await see();await fill('legpress',190);await add('legpress');await wait(150);await reopen();await wait(500);assert.deepEqual(await vals('legpress'),['190','4','8'],'the newest one')});

t('last save: in the boxes from the first moment, before the log has loaded and with no connection',{store:year()},async({g,wait,vals,ready,add,q,set,tx,store})=>{
const now=await vals('chestpress'),keep=await mem(g);assert.deepEqual(keep.chestpress.v,now.map(Number));assert(Object.keys(keep).length>15);
await g.addInitScript(k=>{localStorage.clear();localStorage.setItem('gym-machine-log-last',k);window.__T.offline=true;const look=()=>{const e=document.querySelector('#m-chestpress');if(e?.querySelector('.num b')?.textContent){window.__first=[...e.querySelectorAll('.num b')].map(b=>b.textContent).join()+' '+e.querySelector('.last').textContent;o.disconnect()}},o=new MutationObserver(look);o.observe(document,{childList:true,subtree:true})},JSON.stringify(keep));
await g.reload();await wait(200);assert.equal(await g.evaluate(()=>window.__first.split(' ')[0]),now.join(),'right at the first drawing');assert.deepEqual(await vals('chestpress'),now);assert(await ready('chestpress'));assert.match(await lastOf(g,'chestpress'),/^Last save: \w/);assert.deepEqual(await vals('hacksquat'),W3,'never saved: the default');
assert.equal(await tx('#cal'),'–','the log itself is not there yet');await add('chestpress');await wait(150);assert.deepEqual((await q())[0].e.v,now.map(Number),'one tap adds the last save');assert.equal(await lastOf(g,'chestpress'),'Last save: today');
const n=(await store())[day(0)].e.length;await set({offline:false});await g.evaluate(()=>dispatchEvent(new Event('online')));await wait(900);assert.deepEqual(await vals('chestpress'),now);assert.equal((await q()).length,0);const e=(await store())[day(0)].e;assert.equal(e.length,n+1,'saved once the connection is back');assert.deepEqual(e.at(-1).v,now.map(Number));assert.notEqual(await tx('#cal'),'–')});

t('last save: on a new phone a quick tap cannot save a default while the log is loading',{store:year(),cfg:{listenDelay:1500}},async({g,store,wait,vals,ready,add,wheels,shut})=>{
assert.deepEqual(await vals('chestpress'),['','2','15']);assert(!await ready('chestpress'));assert(!await ready('chair'));await add('chestpress');await wait(100);assert.equal((await g.evaluate(()=>window.__T.log)).length,0);assert.equal((await wheels())[0],'100');
await wait(1500);const l=(await mem(g)).chestpress.v;assert.deepEqual(await wheels(),l.map(String),'the wheels move to the last save once it is there');await shut();assert.deepEqual(await vals('chestpress'),l.map(String));assert(await ready('chestpress'));assert(await ready('hacksquat'));assert.deepEqual(await vals('hacksquat'),W3)});

t('last save: shows the old numbers once they are changed, and nothing moves',{store:year()},async({g,vals,wait,add})=>{
for(const[m,re]of[['chestpress',/^Last save: 90 lb, 3 × 10$/],['lowback',/^Last save: 110 lb, 3 × 12$/],['treadmill',/^Last save: 20 min, 2%, 1\.6 km$|^Last save: 20 min, 2%, 2\.57 km$/]]){const was=await lastOf(g,m);assert.match(was,/^Last save: (today|yesterday|\w{3}, \w{3} \d+)$/);
const top=()=>g.locator(`#m-${m} .in`).evaluate(e=>Math.round(e.getBoundingClientRect().top));await g.locator(`#m-${m}`).evaluate(e=>e.scrollIntoView({block:'center'}));const y=await top();await g.tap(`#m-${m} [data-n="1"]`);assert.match(await lastOf(g,m),re);assert(Math.abs(await top()-y)<=1,m+' moved '+(await top()-y));
await g.tap(`#m-${m} [data-n="-1"]`);assert.equal(await lastOf(g,m),was,'back again');assert(Math.abs(await top()-y)<=1,m+' moved back')}});

t('last save: on an earlier day, the numbers up to that day; adding there does not change today',{store:{...ME,[day(9)]:{date:back(9),e:[{id:'a1',m:'legpress',v:[150,3,10],t:1}]},[day(0)]:{date:back(0),e:[{id:'a2',m:'legpress',v:[180,3,8],t:Date.now()-9e5},{id:'a3',m:'row',v:[70,3,9],t:Date.now()-8e5}]}}},async({g,vals,wait,fill,add,store})=>{
assert.deepEqual(await vals('legpress'),['180','3','8']);for(let i=0;i<4;i++)await g.tap('#prev');assert.deepEqual(await vals('legpress'),['150','3','10']);assert.deepEqual(await vals('row'),['70','3','9'],'nothing before that day: the first one known');
await fill('legpress',165);await add('legpress');await wait(150);assert.deepEqual((await store())[day(4)].e[0].v,[165,3,10]);assert.deepEqual(await vals('legpress'),['165','3','10'],'stays as just saved');await g.tap('#past');assert.deepEqual(await vals('legpress'),['180','3','8'])});

t('last save: follows a correction, falls back after a delete, and undo brings it back',{store:{...ME,[day(3)]:{date:back(3),e:[{id:'a1',m:'curl',v:[40,3,12],t:1}]}}},async({g,vals,wait,fill,add,type,save})=>{
await fill('curl',55,3,9);await add('curl');await wait(150);await g.tap('.plate');await type('60');await save();await wait(400);assert.deepEqual(await vals('curl'),['60','3','9'],'Save on a logged exercise counts');
await g.tap('.plate');await g.tap('#dial [data-a=del]');await wait(400);assert.deepEqual(await vals('curl'),['40','3','12']);assert.equal((await mem(g)).curl.v[0],40);await g.tap('#toast button');await wait(150);assert.deepEqual(await vals('curl'),['60','3','9']);assert.equal((await mem(g)).curl.v[0],60)});

t('last save: hiding keeps it, and another device’s newer save wins',{store:seed()},async({g,vals,wait,tab,reopen})=>{
await g.tap('#m-chestpress .hide');await wait(120);await tab('set');await g.tap('.opt[data-k=hid]');await g.tap('#hid [data-a=show][data-m=chestpress]');await wait(400);await tab('log');assert.deepEqual(await vals('chestpress'),['90','3','10']);
await g.evaluate(k=>{const T=window.__T,d=JSON.parse(JSON.stringify(T.store[k]));d.e.push({id:'zz',m:'chestpress',v:[97.5,4,9],t:Date.now()});T.store[k]=d;T.fire()},day(0));await wait(80);assert.deepEqual(await vals('chestpress'),['97.5','4','9'])});

t('last save: a damaged memory on the phone is ignored',{store:seed()},async({g,vals,wait})=>{
for(const bad of['{','[1]','"x"','null','{"chestpress":5}','{"chestpress":{"d":"x","v":[1,2,3]},"nope":{"d":"2026-01-01","v":[1]},"row":{"d":"2026-01-01","v":["<b>",2,3]},"curl":{"d":"2026-01-01","v":[1,2]},"__proto__":{"d":"2026-01-01","v":[1,2,3]}}']){
await g.addInitScript(b=>{for(const k of Object.keys(localStorage))if(!k.startsWith('muscle-museum/'))localStorage.removeItem(k);localStorage.setItem('gym-machine-log-last',b)},bad);await g.reload();await wait(350);assert.deepEqual(await vals('chestpress'),['90','3','10'],bad);assert.deepEqual(await vals('curl'),['45','3','10'],bad);assert.deepEqual(await vals('hacksquat'),W3,bad)}});

/* the logo */
for(const w of[320,375,390])t(`the logo: on every tab and clear of the title, ${w} wide`,{store:year(),w},async({g,tab,wait})=>{const titles=new Set();
const see=async where=>{const r=await g.evaluate(()=>{const h=[...document.querySelectorAll('header')].find(e=>e.offsetParent),q=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},l=h.querySelector('.logo');return{logo:q(l),name:l.getAttribute('aria-label'),rest:[...h.querySelectorAll('.top>*:not(.logo),.top h1,.top span')].map(q),title:h.querySelector('h1').innerText,wide:document.documentElement.scrollWidth}});titles.add(r.title);where+=' '+r.title;
assert.deepEqual([r.logo[2]-r.logo[0],r.logo[3]-r.logo[1]].map(Math.round),[39,39],where);assert.equal(r.name,'Muscle Museum');assert(Math.abs(r.logo[2]-(w-14))<.6,where+': in line with the edge of what is below '+r.logo);for(const o of r.rest)assert(o[2]<=r.logo[0]+.5,where+': clear of the title '+[o,r.logo]);assert(r.wide<=w,where)};
await see('log');for(let i=0;i<8;i++){await g.tap('#prev');await wait(60);await see('log')}
await tab('tot');for(const p of['week','month','year']){await g.tap(`[data-p=${p}]`);await wait(60);await see(p);for(let i=0;i<(p==='year'?1:10);i++){if(await g.isDisabled('#older'))break;await g.tap('#older');await wait(50);await see(p)}}
await tab('set');await see('settings');for(const n of['Today','Yesterday','This week','Last week','September','Settings'])assert(titles.has(n),n+' was seen: '+[...titles])});

const inks=g=>g.evaluate(()=>{const s=e=>getComputedStyle(e),L=[...document.querySelectorAll('header .logo,.about .logo')],v=k=>s(document.documentElement).getPropertyValue(k).trim();return{n:L.length,fill:[...new Set(L.map(l=>s(l).fill))].join(' and '),on:s(document.querySelector('.about .logo')).backgroundColor,field:v('--field'),black:v('--black'),pin:v('--pin'),marked:[...document.querySelectorAll('[name=logo]:checked')].map(x=>x.value).join()}}),WHITE='rgb(255, 255, 255)';
t('the logo: drawn in one colour, white to begin with, and with the name at the end of Settings',{store:ME},async({g,tab,wait,store})=>{
const c=await inks(g);assert.equal(c.n,4);assert.equal(c.fill,WHITE);assert.equal(c.on,rgb(c.field),'at the end of Settings it sits on the main colour');const b=await g.evaluate(()=>{const b=document.querySelector('#t-log .logo use').getBBox();return[b.x,b.y,b.width,b.height].map(x=>Math.round(x*10)/10)});assert.deepEqual(b,[2,2,44,44],'the drawing is there');assert.equal(await g.locator('img:not(.pages img),[style*=base64]').count(),0);
await tab('set');assert.equal((await inks(g)).marked,'white');assert.deepEqual((await store())[P],ME[P],'nothing saved by looking');await g.locator('.about').scrollIntoViewIfNeeded();await wait(80);const[a,n]=[await g.locator('.about .logo').boundingBox(),await g.locator('.about b').boundingBox()];assert.deepEqual([a.width,a.height],[52,52]);assert(n.x>a.x+52&&n.y>a.y&&n.y+n.height<a.y+52,'name beside it');assert.equal(await g.locator('.about').innerText(),'Muscle Museum')});

t('logo colour: white, black or the secondary colour, at once on every tab and kept in the account',{store:ME},async({g,tab,wait,store,reopen,paint,row})=>{
await tab('set');const is=async(k,want,why)=>{const c=await inks(g);assert.equal(c.fill,want(c),why);assert.equal(c.marked,k,why)};
for(const[k,want]of[['black',c=>rgb(c.black)],['second',c=>rgb(c.pin)],['white',()=>WHITE],['second',c=>rgb(c.pin)]]){await paint('logo',k);await wait(120);await is(k,want,k);assert.equal((await store())[P].logo,k);assert.equal(await row('logo'),{white:'White',black:'Black',second:'Secondary'}[k])}
await paint('second','navy');await wait(100);await is('second',()=>rgb('#14224f'),'follows a new secondary colour');await paint('skin','gold');await wait(100);await is('second',()=>rgb('#14224f'),'and stays when the main colour changes');assert.deepEqual((await store())[P],{...ME[P],logo:'second',second:'navy',theme:'gold'},'the other settings are as they were');
await g.context().addInitScript(()=>{window.__first=null;new MutationObserver((_,o)=>{if(document.body){window.__first=document.documentElement.style.getPropertyValue('--logo');o.disconnect()}}).observe(document,{childList:true,subtree:true})});await reopen();assert.equal(await g.evaluate(()=>window.__first),'#14224f','no flash of white');await wait(500);let c=await inks(g);assert.equal(c.fill,rgb('#14224f'),'the log, after reopening');await tab('set');await is('second',()=>rgb('#14224f'),'after reopening');
await g.evaluate(()=>localStorage.removeItem('gym-machine-log-look'));await reopen();await wait(500);c=await inks(g);assert.equal(c.fill,rgb('#14224f'),'the log, on a new phone');await tab('set');await is('second',()=>rgb('#14224f'),'on a new phone')});

t('logo colour: not picked, it is white, or black where white would fade; picked, it stays',{store:ME},async({g,tab,wait,store,paint})=>{
await tab('set');for(const k of['orange','red','pink','purple','blue','sky','teal','green','lime','gold','wine','navy','graphite','marble']){await paint('skin',k);await wait(50);const c=await inks(g),pale=['lime','gold','marble'].includes(k);assert.equal(c.marked,pale?'black':'white',k);assert.equal(c.fill,pale?rgb(c.black):WHITE,k)}
assert.equal((await store())[P].logo,undefined,'still not picked');await paint('logo','white');await wait(100);let c=await inks(g);assert.equal(c.marked,'white','white on marble if that is what was picked');assert.equal(c.fill,WHITE);await paint('skin','navy');await paint('logo','black');await wait(100);c=await inks(g);assert.equal(c.fill,rgb(c.black));await paint('skin','orange');await wait(80);assert.equal((await inks(g)).marked,'black')});

t('logo colour: tapping the one already marked keeps it',{store:ME},async({g,tab,wait,store,paint})=>{await tab('set');await paint('logo','white');await wait(120);assert.equal((await store())[P].logo,'white');await paint('skin','marble');await wait(80);const c=await inks(g);assert.equal(c.marked,'white');assert.equal(c.fill,WHITE)});

t('logo colour: with your own main colour, by keyboard, and changed on another device',{store:{[P]:{...ME[P],theme:'own',tint:'#fff3a0'}}},async({g,tab,wait,store})=>{
await tab('set');assert.equal((await inks(g)).marked,'black','a pale colour of your own');await g.evaluate(()=>{const i=document.querySelector('#tint');i.value='#3a1466';i.dispatchEvent(new Event('input',{bubbles:true}))});assert.equal((await inks(g)).fill,WHITE,'while still picking');await wait(500);assert.equal((await inks(g)).marked,'white');
await g.tap('.opt[data-k=logo]');await g.focus('#logo-white');await g.keyboard.press('ArrowRight');await wait(120);assert.equal((await store())[P].logo,'black');assert.equal(await g.evaluate(()=>document.activeElement.id),'logo-black');await g.keyboard.press('ArrowRight');await wait(120);assert.equal((await store())[P].logo,'second');
await g.evaluate(k=>{const T=window.__T;T.store[k]={...T.store[k],logo:'black'};T.fire()},P);await wait(80);assert.equal((await inks(g)).marked,'black')});

for(const w of[320,390])t(`logo colour: easy to tap and shown as it will look, ${w} wide`,{store:{[P]:{...ME[P],theme:'blue',second:'yellow'}},w},async({g,tab,wait})=>{await tab('set');await g.tap('.opt[data-k=logo]');await wait(260);
const r=await g.evaluate(()=>({wide:document.documentElement.scrollWidth,own:[...document.querySelectorAll('.marks label')].map(l=>{const b=l.getBoundingClientRect(),i=l.querySelector('i').getBoundingClientRect(),m=l.querySelector('svg').getBoundingClientRect(),t=document.createRange();t.selectNodeContents(l.lastChild);const s=getComputedStyle(l.querySelector('svg'));return{t:l.innerText.trim(),w:b.width,h:b.height,ok:m.left>i.left&&m.right<i.right&&m.top>i.top&&m.bottom<i.bottom,lines:t.getClientRects().length,fits:t.getBoundingClientRect().width<=b.width,fill:s.fill,seen:s.opacity,bg:getComputedStyle(l.querySelector('i')).backgroundColor}})}));const c=await inks(g);
assert(r.wide<=w);assert.deepEqual(r.own.map(x=>x.t),['White','Black','Secondary']);assert.deepEqual(r.own.map(x=>x.fill),[WHITE,rgb(c.black),rgb('#ffe14d')]);for(const x of r.own)assert(x.w>=80&&x.h>=88&&x.ok&&x.fits&&x.lines===1&&x.seen==='1'&&x.bg===rgb(c.field),JSON.stringify(x))});

t('logo colour: a damaged setting falls back to white',{store:{[P]:{...ME[P],logo:'constructor'}}},async({g,tab})=>{assert.equal((await inks(g)).fill,WHITE);await tab('set');assert.equal((await inks(g)).marked,'white')});

/* the wheels */
const LATER=`window.__later??=(()=>{const n=performance.now.bind(performance);let a=0;performance.now=()=>n()+a;return()=>{a+=1e3}})()`; // in the page: as if a second went by
const swipe=async(g,j,lines,{steps=Math.max(4,Math.ceil(Math.abs(lines)*4)),gap=8,rest=90}={})=>{ // a finger on wheel j: down, along by so many lines, a rest, up
const b=await g.locator('.wheel').nth(j).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2+(lines>0?70:-70),c=await g.context().newCDPSession(g),to=(type,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:y===undefined?[]:[{x,y}]});
const slop=15*Math.sign(lines);await to('touchStart',y);await to('touchMove',y-slop);for(let i=1;i<=steps;i++){await to('touchMove',y-slop-44*lines*i/steps);await g.waitForTimeout(gap)}await g.waitForTimeout(rest);await to('touchEnd');await c.detach();await g.waitForTimeout(450)};
const still=g=>g.locator('.wheel').evaluateAll(a=>a.map(w=>[w.scrollTop%44,w.list[Math.round(w.scrollTop/44)]===w.list[w.at]]));
t('wheels: a swipe changes that number alone, stops on a line, and counts at once',{store:seed()},async({g,tx,store,wait,wheels,vals,save,shut})=>{
await g.locator('#m-chestpress').evaluate(e=>e.scrollIntoView({block:'center'}));const y=await g.evaluate(()=>scrollY);await g.tap('#m-chestpress .num');assert.equal(await tx('#d-name'),'Chest press');assert.match(await tx('#dial .sub'),/^Last save: 90 lb, 3 × 10, /);assert.deepEqual(await wheels(),['90','3','10']);const c0=await tx('#dial .out');await wait(250);
await swipe(g,0,4);assert.deepEqual(await wheels(),['110','3','10']);assert.deepEqual(await still(g),[[0,true],[0,true],[0,true]]);assert.notEqual(await tx('#dial .out'),c0);await swipe(g,1,1);await swipe(g,2,-2.4);const w=await wheels();assert.deepEqual(w.slice(0,2),['110','4']);assert(['7','8'].includes(w[2]),'a swipe that stops between two goes to one of them: '+w[2]);assert.deepEqual(await still(g),[[0,true],[0,true],[0,true]]);
assert.equal(await g.evaluate(()=>scrollY),y,'the list behind has not moved');assert.deepEqual(await g.locator('.wheel').evaluateAll(a=>a.map(w=>[w.getAttribute('aria-label'),w.getAttribute('aria-valuetext')])),[['Pounds','110'],['Sets','4'],['Reps',w[2]]]);
await swipe(g,1,-9);assert.equal((await wheels())[1],'1','stops at the first one');await swipe(g,1,3);await shut();assert.deepEqual(await vals('chestpress'),['110','4',w[2]],'closing keeps them in the list');assert.equal((await g.evaluate(()=>window.__T.log)).length,0,'without adding');
await g.tap('#m-chestpress .num');await save();await wait(150);assert(!await g.isVisible('#dial'));assert.deepEqual((await store())[day(0)].e.at(-1).v,[110,4,+w[2]]);assert.match(await tx('#toast'),/Chest press added/);assert.deepEqual(await vals('chestpress'),['110','4',w[2]])});

t('wheels: a long run, as from a flick or a mouse wheel, still stops on a line',{store:ME,mobile:false,w:900},async({g,wheels,tx,wait})=>{await g.click('#m-legpress .num');await wait(250);const b=await g.locator('.wheel').first().boundingBox();await g.mouse.move(b.x+b.width/2,b.y+b.height/2);const rest=()=>g.evaluate(async()=>{const w=document.querySelector('.wheel');for(let n=0,y=-1,i=0;n<12&&i<400;i++){await new Promise(requestAnimationFrame);n=w.scrollTop===y?n+1:0;y=w.scrollTop}}); // until it has stopped
for(const d of[610,333,-215]){await g.mouse.wheel(0,d);await wait(250);await rest();assert.deepEqual((await still(g))[0],[0,true],'after '+d)}assert.equal((await wheels())[0],String(100+5*Math.round(728/44)));assert.match(await tx('#dial .out'),/cal/);await g.mouse.wheel(0,-9e3);await wait(250);await rest();assert.equal((await wheels())[0],'0','stops at the first one');assert(await g.isVisible('#dial'))});

t('wheels: every exercise opens on the numbers in its row, in order and within the limits',{store:year()},async({g})=>{await g.evaluate(LATER);const r=await g.evaluate(async()=>{const bad=[],go=q=>document.querySelector(q).click();
for(const m of M){const row=[...document.querySelectorAll(`#m-${m.id} .num b`)].map(b=>b.textContent);for(let i=0;i<m.f.length;i++){go(`#m-${m.id} .box:nth-child(${i+1}) .num`);const ws=[...document.querySelectorAll('.wheel')];if(ws.length!==m.f.length)bad.push(m.id+' wheels');
ws.forEach((w,j)=>{const f=FIELD[m.f[j]],t=w.querySelector('.on').textContent,x=row[j]==='–'||!row[j]?WHEEL[m.f[j]][1]:+row[j];if(+t.replace(',','')!==x)bad.push(`${m.id} ${m.f[j]} shows ${t}, row ${row[j]}`);if(Math.abs(w.scrollTop-w.at*44)>.5)bad.push(m.id+' not in the middle '+w.scrollTop);
if(w.list.some((v,k)=>k&&v<=w.list[k-1])||w.list[0]<f[2]||w.list.at(-1)>f[3])bad.push(m.id+' order or limits');if(w.children.length!==w.list.length)bad.push('children');if(w.previousElementSibling.textContent!==f[5])bad.push('unit')});
if(document.activeElement!==ws[i])bad.push(m.id+' '+i+' the one tapped has the focus');go('#dial [data-a=shut]');__later()}}return bad});assert.deepEqual(r,[])});

t('wheels: the steps',{store:ME},async({g})=>{await g.evaluate(LATER);const r=await g.evaluate(()=>{const o={};for(const m of['legpress','treadmill','rower','stairs','dips','chair']){document.querySelector(`#m-${m} .num`).click();document.querySelectorAll('.wheel').forEach((w,j)=>{const l=w.list;o[BY[m].f[j]]=[l[0],l[1],l.at(-2),l.at(-1),l.length]});document.querySelector('#dial [data-a=shut]').click();__later()}return o});
assert.deepEqual(r,{lb:[0,5,990,1000,151],sets:[1,2,19,20,20],reps:[1,2,99,100,100],min:[1,2,235,240,120],inc:[0,.5,39,40,56],km:[.1,.2,49.5,50,260],m:[100,200,41500,42000,164],fl:[1,2,495,500,180],help:[0,5,295,300,61],plus:[0,5,195,200,41]})});

t('wheels: a tap on a number above or below brings it to the middle',{store:ME},async({g,wheels,wait})=>{await g.tap('#m-legpress .num');await wait(250);assert.equal(await g.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),'none','no outline after a tap');const b=await g.locator('.wheel').nth(2).boundingBox();await g.touchscreen.tap(b.x+b.width/2,b.y+b.height/2+44);await wait(500);assert.deepEqual(await wheels(),['100','2','16']);await g.touchscreen.tap(b.x+b.width/2,b.y+b.height/2-88);await wait(500);assert.deepEqual(await wheels(),['100','2','14']);await g.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await wait(200);assert.deepEqual(await wheels(),['100','2','14'],'the middle one does nothing');assert(!await g.isVisible('.boxes'))});

t('wheels: by keyboard, and number keys start typing',{store:ME,mobile:false,w:900},async({g,wheels,wait,store,tx})=>{const k=x=>g.keyboard.press(x);
await g.focus('#m-legpress .num');await k('Enter');assert.equal(await g.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Pounds');const ring=()=>g.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle);assert.equal(await ring(),'solid','a keyboard shows where it is');for(const x of['ArrowUp','ArrowUp','ArrowDown','PageUp'])await k(x);assert.equal((await wheels())[0],'130');await k('Tab');await k('ArrowRight');await k('Tab');await k('Home');assert.deepEqual(await wheels(),['130','3','1']);await k('End');assert.equal((await wheels())[2],'100');await k('ArrowUp');assert.equal((await wheels())[2],'100','stops at the last');
await k('1');await k('2');assert.deepEqual(await g.locator('.boxes input').evaluateAll(a=>a.map(i=>i.value)),['130','3','12']);await k('Enter');await wait(150);assert.deepEqual((await store())[day(0)].e[0].v,[130,3,12]);assert(!await g.isVisible('#dial'));await wait(300);
assert.equal(await g.evaluate(()=>document.activeElement.closest('.m')?.id),'m-legpress','back where you were');await k('Enter');await k('Enter');await wait(150);assert.equal((await store())[day(0)].e.length,2,'Enter on a wheel adds')});

t('wheels: an odd weight can be typed, and is on the wheel from then on',{store:ME},async({g,wheels,type,save,wait,store,vals,shut,reopen,tx})=>{
await g.tap('#m-curl .num');await type('47.5');await g.tap('[data-a=keys]');assert.deepEqual(await wheels(),['47.5','2','15']);assert.deepEqual(await g.locator('.wheel').first().evaluate(w=>w.list.slice(w.at-1,w.at+2)),[45,47.5,50]);await wait(100);await swipe(g,0,1);assert.equal((await wheels())[0],'50');await swipe(g,0,-1);assert.equal((await wheels())[0],'47.5');await save();await wait(150);assert.deepEqual((await store())[day(0)].e[0].v,[47.5,2,15]);
await wait(300);await g.tap('#m-curl .num');await swipe(g,0,3);assert.equal((await wheels())[0],'60');await shut();await g.tap('#m-curl .num');assert((await g.locator('.wheel').first().evaluate(w=>w.list)).includes(47.5),'the last save stays on it');await type('2,5');assert.match(await tx('#dial .out'),/cal/);await g.tap('[data-a=keys]');assert.equal((await wheels())[0],'2.5','a comma works too');await type('');await g.tap('[data-a=keys]');assert.equal((await wheels())[0],'47.5','an emptied box goes back to the last save');await shut();assert.deepEqual(await vals('curl'),['47.5','2','15'])});

t('wheels: Esc and a tap beside the sheet close it too, and keep the numbers',{store:ME},async({g,wheels,wait,vals})=>{await g.tap('#m-legext .num');await swipe(g,0,1);await g.keyboard.press('Escape');await wait(400);assert(!await g.isVisible('#dial'));assert.deepEqual(await vals('legext'),['105','2','15']);
await g.tap('#m-legext .num');assert.deepEqual(await wheels(),['105','2','15']);await swipe(g,1,2);await g.touchscreen.tap(190,20);await wait(400);assert(!await g.isVisible('#dial'));assert.deepEqual(await vals('legext'),['105','4','15']);await g.tap('#m-legext .num');await swipe(g,0,-1);await swipe(g,1,-2);await g.tap('dialog[open] .x');await wait(400);assert.equal(await g.evaluate(()=>localStorage.getItem('gym-machine-log-draft')),null,'back at the usual numbers: nothing kept')});

t('wheels: the second half of a double tap does not reach what is behind the sheet',{store:ME},async({g,wait,store,save})=>{await g.tap('#m-legpress .num');await wait(250);const b=await g.locator('#dial .cta').boundingBox();for(const x of[.5,.93]){await g.touchscreen.tap(b.x+b.width*x,b.y+b.height/2);await g.touchscreen.tap(b.x+b.width*x,b.y+b.height/2);await wait(500);if(x<.9){assert.equal((await store())[day(0)].e.length,1,'added once');assert(await g.isVisible('#t-log'));assert(!await g.isVisible('dialog[open]'));await g.tap('#m-legpress .num');await wait(250)}}assert.equal((await store())[day(0)].e.length,2,'and not undone')});

t('wheels: numbers saved on another phone while the sheet is open',{store:seed()},async({g,wheels,wait,vals,tx})=>{const other=(m,v)=>g.evaluate(([k,m,v])=>{const T=window.__T,d=JSON.parse(JSON.stringify(T.store[k]));d.e.push({id:'o'+Math.round(v[0]),m,v,t:Date.now()});T.store[k]=d;T.fire()},[day(0),m,v]);
await g.tap('#m-chestpress .num');await other('chestpress',[97.5,4,9]);await wait(120);assert.deepEqual(await wheels(),['97.5','4','9'],'not touched: follows');assert.equal(await tx('#dial .sub'),'Last save: 97.5 lb, 4 × 9, today');await swipe(g,2,1);await other('chestpress',[120,5,5]);await wait(80);assert.deepEqual(await wheels(),['97.5','4','10'],'touched: stays');await g.tap('dialog[open] .x');await wait(380);assert.deepEqual(await vals('chestpress'),['97.5','4','10'])});

t('wheels: a logged exercise deleted on another phone while being changed',{store:seed()},async({g,wait,tx})=>{await g.tap('.plate');await swipe(g,0,2);await g.evaluate(k=>{const T=window.__T,d=JSON.parse(JSON.stringify(T.store[k]));d.e.pop();T.store[k]=d;T.fire()},day(0));await wait(80);assert(!await g.isVisible('#dial'));assert.equal(await g.evaluate(()=>localStorage.getItem('gym-machine-log-draft')),null);assert.match(await tx('.plate'),/Seated leg curl/)});

t('wheels: changing and adding on an earlier day, plainly marked',{store:seed()},async({g,wait,tx,store,save,wheels})=>{await g.tap('#prev');await g.tap('#m-curl .num');assert.equal(await tx('#dial .cta'),'Add to yesterday');await swipe(g,0,1);await save();await wait(400);assert.deepEqual((await store())[day(1)].e.map(e=>[e.m,e.v]),[['curl',[50,3,10]]]);await g.tap('.plate');assert.equal(await tx('#dial .sub'),'Logged yesterday: 50 lb, 3 × 10');await swipe(g,1,1);await save();await wait(400);assert.deepEqual((await store())[day(1)].e[0].v,[50,4,10]);
await g.tap(`.day[data-d="${back(4)}"]`);await g.tap('#m-curl .num');assert.match(await tx('#dial .cta'),/^Add to \w{3}, \w{3} \d+$/)});

t('typing: the boxes sit at the top of the screen, clear of the number keys',{store:ME,h:664},async({g,type,wait})=>{for(const[w,h]of[[390,664],[375,553],[320,568]]){await g.setViewportSize({width:w,height:h});await g.tap('#m-treadmill .num');await type(30,2,4.5);const r=await g.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect();return{top:q('#dial').top,cta:q('#dial .cta').bottom,on:document.activeElement.tagName,mode:document.activeElement.inputMode,size:parseFloat(getComputedStyle(document.activeElement).fontSize)}});assert.equal(Math.round(r.top),0);assert(r.cta<h-240,`${w}x${h}: ${r.cta}`);assert.deepEqual([r.on,r.mode],['INPUT','decimal']);assert(r.size>=16);await g.tap('dialog[open] .x');await wait(380)}});

t('body weight: a wheel in Settings, right away in the numbers',{store:ME},async({g,tab,tx,row,wheels,save,wait,store,shut,type})=>{const c=await tx('#m-legpress .out');await tab('set');assert.equal(await row('lb'),'180 lb');await g.tap('.opt[data-a=weigh]');assert.deepEqual(await wheels(),['180']);await swipe(g,0,7);assert.deepEqual(await wheels(),['187']);await shut();assert.equal(await row('lb'),'180 lb','closing without Save changes nothing');assert.equal((await store())[P].lb,180);
await g.tap('.opt[data-a=weigh]');assert.deepEqual(await wheels(),['180']);await swipe(g,0,7);await save();await wait(150);assert.equal((await store())[P].lb,187);assert.equal(await row('lb'),'187 lb');assert.match(await tx('#toast'),/now use 187 lb/);await wait(300);await tab('log');assert.notEqual(await tx('#m-legpress .out'),c)});

t('wheels: closing while one is still rolling keeps the next exercise’s numbers clean',{store:seed()},async({g,wheels,wait,vals,tx})=>{for(const how of['shut','Escape']){await g.tap('#m-chestpress .num');await wait(250);await g.evaluate(()=>{window.__w=document.querySelector('.wheel');__w.scrollTo({top:4400,behavior:'smooth'})});const late=()=>g.evaluate(()=>{__w.dispatchEvent(new Event('scroll'))});await wait(60);if(how==='shut')await g.tap('#dial .x');else await g.keyboard.press('Escape');await late();await wait(380);const v=await vals('chestpress');assert(+v[0]>=90&&+v[0]<590,'what it had reached: '+v);assert.deepEqual(v.slice(1),['3','10']);
await g.tap('#m-row .num');assert.deepEqual(await wheels(),['100','3','10']);await late();await wait(700);assert.deepEqual(await wheels(),['100','3','10'],'after '+how);await g.tap('#dial .x');await wait(380);assert.deepEqual(await vals('row'),['100','3','10'])}});

t('typing starts on the number that was tapped, and going back returns to it',{store:seed()},async({g,wait,wheels,shut})=>{const on=()=>g.evaluate(()=>[document.activeElement.tagName,document.activeElement.getAttribute('aria-label')]);await g.tap('#m-row .box:nth-child(2) .num');assert.deepEqual(await on(),['DIV','Sets']);await g.tap('[data-a=keys]');assert.deepEqual(await on(),['INPUT','Sets']);await g.keyboard.type('5');assert.equal(await g.inputValue('.boxes label:nth-child(2) input'),'5','it replaces the old one');await g.tap('[data-a=keys]');assert.deepEqual(await on(),['DIV','Sets']);assert.deepEqual(await wheels(),['100','5','10']);await swipe(g,2,2);await g.tap('[data-a=keys]');assert.deepEqual(await on(),['INPUT','Reps'],'or on the one last turned')});

t('sheets: a tap beside one closes it; a tap that starts inside never does, even when the sheet moves',{store:ME},async({g,tab,wait})=>{await tab('set');const up=()=>g.isVisible('dialog[open]'),box=()=>g.locator('dialog[open]').boundingBox();
for(const how of['tap','click']){await g.tap('.opt[data-k=load]');await wait(300);await g.evaluate(()=>{document.querySelector('#paste').hidden=false});await wait(60);const low=(await box()).y;assert(low>100);await g[how]('#paste');await wait(400);assert(await up(),how+' on the box to paste into');assert((await box()).y<1,'moved to the top');assert.equal(await g.evaluate(()=>document.activeElement.id),'paste');
const b=await box();await g[how==='tap'?'touchscreen':'mouse'][how](b.x+3,b.y+b.height/2);await wait(100);assert(await up(),how+' on the edge of the sheet itself');await g[how==='tap'?'touchscreen':'mouse'][how](200,b.y+b.height+60);await wait(100);assert(!await up(),how+' beside it');await wait(380)}});

/* the settings screen */
t('settings: short groups, each row says what is picked',{store:{[P]:{...ME[P],theme:'blue',mode:'dark',lb:0}}},async({g,tab,wait})=>{await tab('set');assert.deepEqual(await g.locator('#t-set h2').allInnerTexts(),['Colours','About you','Your log','More']);assert.equal(await g.locator('#t-set input').count(),0,'no switches or swatches loose on the page');
assert.deepEqual(await g.locator('.opt:visible').evaluateAll(a=>a.map(b=>b.innerText.replace(/\s+/g,' ').trim())),['Main Blue','Secondary Gold','Logo White','Background Dark','Body weight Not set','Sex Male','Years lifting Under 1 year','Hidden exercises None',...KIND==='web'?['Back up Never','Restore','How to use','Share this app']:['Back up','Restore'],'How the numbers are worked out']);
assert((await g.evaluate(()=>document.querySelector('#t-set').getBoundingClientRect().height))<1400,'not much more than one screen long')});

t('settings: the Share row, where Claude offers it, looks like the others',{store:ME},async({g,tab,wait})=>{await tab('set');assert(!await g.isVisible('claude-share'),'not there until it is offered');const line=()=>g.evaluate(()=>getComputedStyle(document.querySelector('.opt[data-k=how]')).borderTopWidth);assert.equal(await line(),'0px','no stray line above the first row');
await g.evaluate(()=>{document.querySelector('claude-share').hidden=false});for(const w of[320,390,700]){await g.setViewportSize({width:w,height:700});const r=await g.evaluate(()=>['claude-share .opt','.opt[data-k=how]'].map(q=>{const r=document.querySelector(q).getBoundingClientRect(),s=getComputedStyle(document.querySelector(q));return[r.left,r.width,s.paddingLeft,s.fontSize,s.color]}));assert.deepEqual(r[0],r[1],String(w))}assert.equal(await line(),'1px');assert.equal((await g.locator('claude-share .opt').innerText()).trim(),'Share this app')});

t('settings: the short lists mark what is picked, say why they ask, and close when one is picked',{store:ME},async({g,tab,tx,wait,store,choose,row})=>{await tab('set');for(const[k,n,v,want,why]of[['mode',3,'light','Light',null],['sex',3,'','Not set',/muscle estimate/],['exp',3,'2','Over 3 years',/first years/]]){await g.tap(`.opt[data-k=${k}]`);assert.equal(await g.locator('.opts button').count(),n);assert.equal(await g.locator('.opts [aria-pressed=true]').count(),1);if(why)assert.match(await tx('#menu .sub'),why);await wait(50);await g.tap(`#menu [data-v="${v}"]`);assert(!await g.isVisible('#menu'));assert.equal(await row(k),want);await wait(380)}
const p=(await store())[P];assert.deepEqual([p.mode,p.sex,p.exp],['light','',2])});

t('settings: how the numbers are worked out opens and closes',{store:ME},async({g,tab,tx,shut})=>{await tab('set');await g.tap('.opt[data-k=how]');assert.match(await tx('#p-how'),/Calories[\s\S]*American College[\s\S]*Muscle[\s\S]*111 studies/);assert.equal(await g.evaluate(()=>document.querySelector('#p-how').scrollTop),0);await shut();assert(!await g.isVisible('#p-how'));assert(await g.isVisible('#t-set'))});

const t0=Date.now(),total=jobs.length,lanes=+process.env.LANES||6;await Promise.all(Array.from({length:lanes},async()=>{while(jobs.length)await jobs.shift()()}));console.log(`${pass} of ${total} passed in ${((Date.now()-t0)/1000).toFixed(0)} s, ${lanes} at a time`+(left.length?`; ${left.length} left out, about the Claude account: ${left.join('; ')}`:''));await b.close()})();
