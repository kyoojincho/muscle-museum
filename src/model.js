/* The numbers: machines, muscles, calories and muscle. No page code in here. */
const KG=.45359237,MILE=1.609344; // a pound in kg, a mile in km
// Muscles: name, kg in both sides of a 72 kg adult (rounded from MRI studies of muscle volume), and what they are
const MUSCLE={quad:['quads',3.8,'Front of the thighs. They straighten your knees.'],glute:['glutes',1.8,'The buttocks. They push your hips forward and your legs back.'],
ham:['hamstrings',1.55,'Back of the thighs. They bend your knees.'],add:['inner thighs',2.1,'The adductors. They squeeze your legs together.'],
abd:['outer thighs',1.05,'The abductors, from the side of the hip down the outer thigh. They push your legs apart.'],calf:['calves',1.8,'Back of the lower legs. They lift your heels.'],
chest:['chest',.6,'The pecs. They push your arms forward and together.'],delt:['shoulders',.8,'The deltoids, which wrap over each shoulder. They lift your arms.'],
lat:['lats',.85,'The wide muscles down the sides of your back. They pull your arms down and back.'],trap:['upper back',.65,'The traps and rhomboids, between your neck and shoulder blades. They pull your shoulder blades together.'],
tri:['triceps',.8,'Back of the upper arms. They straighten your elbows.'],bi:['biceps',.75,'Front of the upper arms. They bend your elbows.'],
low:['lower back',.85,'The muscles on both sides of your lower spine. They straighten and steady your back.'],abs:['abs',.35,'Front of your stomach. They curl your upper body forward.'],
obl:['obliques',.5,'Sides of your waist. They twist and bend your upper body.']};
// What can be put in: label, step of the - and + buttons, smallest, largest, default until the exercise has been saved once, words under the number
const FIELD={min:['Minutes',1,1,600,'','min'],inc:['Incline %',.5,0,40,0,'incline %'],km:['Kilometres',.1,.01,160,'','km'],lvl:['Level',1,1,30,'','level'],eff:['Effort, 1 to 10',1,1,10,'','effort 1 to 10'],fl:['Floors',1,1,2000,'','floors'],m:['Metres',100,1,1e5,'','metres'],
lb:['Pounds',5,0,2000,100,'lb'],help:['Pounds of help',5,0,500,100,'lb of help'],plus:['Extra pounds',5,0,500,0,'extra lb'],sets:['Sets',1,1,50,2,'sets'],reps:['Reps',1,1,200,15,'reps'],side:['Reps per side',1,1,200,15,'per side'],body:['Body weight',1,50,900,'','lb']};
/* What the wheels show: first number, where a wheel starts when there is no number yet, then steps and how far each step goes.
   Other numbers within the limits above can be typed, and are on the wheel from then on. */
const WHEEL={min:[1,20,1,90,5,240],inc:[0,0,.5,15,1,40],km:[.1,2,.1,20,.5,50],lvl:[1,5,1,30],eff:[1,5,1,10],fl:[1,60,1,100,5,500],m:[100,4000,100,10000,500,42000],
lb:[0,100,5,500,10,1000],help:[0,100,5,300],plus:[0,0,5,200],sets:[1,2,1,20],reps:[1,15,1,100],side:[1,15,1,100],body:[80,170,1,400]};
const GROUP=[['cardio','Cardio','Cardio'],['legs','Legs','Legs'],['chest','Chest and shoulders','Chest'],['back','Back','Back'],['arms','Arms','Arms'],['core','Core','Core']];
const M=[];
// Cardio: id, name, inputs, muscles (1 = main, less = helping), picture (f = front, b = back, one word = both side by side)
const run=(id,n,f,mus,pic,calc)=>M.push({id,n,g:'cardio',f:f.split(' '),mus,pic,calc});
// Weights: group, id, name, muscles, picture, metres the weight travels, usual working weight as a share of body weight, inputs
const lift=(g,id,n,mus,pic,d,r,f='lb sets reps')=>M.push({id,n,g,f:f.split(' '),mus,pic,d,r});

const met=(x,kg,min)=>x*3.5*kg*min/200;                       // METs to calories
const tidy=x=>String(+x.toFixed(1));
const bike=c=>([min,lvl],kg)=>{const w=25+10*lvl;return{k:(10.8*w/kg+7)*kg*min/200,c,say:`About ${w} watts`}};
const glide=c=>([min,lvl],kg)=>({k:met(5+.4*(lvl-5),kg,min),c});
const spin=([min,eff],kg)=>({k:met(3+eff,kg,min),c:1});
const erg=([min,m],kg)=>{const w=2.8/(min*60/m)**3,s=Math.round(min*30000/m),pace=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} per 500 metres`;
return{k:(4*.8604*w+1.714*kg/KG)*min/60,c:1,say:pace,bad:s<70&&`That works out to ${pace}. Check the minutes and metres.`}};

run('treadmill','Treadmill','min inc km',{quad:1,calf:1,ham:.5,glute:.5},'legs',([min,inc,km],kg)=>{
const s=km*1000/min,kmh=km/min*60,g=inc/100,t=Math.min(1,Math.max(0,(kmh/MILE-3.7)/1.3)); // walking up to 3.7 mph (6 km/h), running from 5 (8 km/h), blended between
const flat=(.1+.1*t)*s,up=(1.8-.9*t)*s*g;
return{k:(flat+up+3.5)*kg*min/200,c:.2+.8*up/(flat+up),say:`${tidy(kmh)} km/h`,bad:kmh>25&&`That works out to ${tidy(kmh)} km/h. Check the minutes and kilometres.`}});
run('elliptical','Elliptical','min lvl',{quad:1,glute:1,ham:.5,calf:.5},'legs',glide(.5));
run('stairs','Stair climber','min fl',{glute:1,quad:1,calf:1,ham:.5},'legs',([min,fl],kg)=>{const f=16*fl/min;
return{k:(1.33*1.8*.2032*f+3.5)*kg*min/200,c:1,say:`${Math.round(f)} steps a minute`,bad:f>200&&`That works out to ${Math.round(f)} steps a minute. Check the minutes and floors.`}});
run('bike','Stationary bike','min lvl',{quad:1,glute:.5,calf:.5},'legs',bike(1));
run('recumbent','Recumbent bike','min lvl',{quad:1,glute:.5,ham:.5},'half',bike(1));
run('spinbike','Spin bike','min eff',{quad:1,glute:1,ham:.5,calf:.5},'legs',spin);
run('rower','Rowing machine','min m',{lat:1,trap:1,quad:1,glute:.5,ham:.5,bi:.5,low:.5},'body',erg);
run('arc','Arc trainer','min lvl',{glute:1,quad:1,ham:.5},'legs',glide(.7));
run('ski','Ski machine','min m',{lat:1,tri:1,abs:.5},'top',erg);
run('airbike','Air bike','min eff',{quad:1,glute:.5,delt:.5,tri:.5,chest:.5},'body',spin);

lift('legs','legpress','Leg press',{quad:1,glute:.5,add:.5},'half',.35,1.3);
lift('legs','legext','Leg extension',{quad:1},'f leg',.35,.5);
lift('legs','seatedcurl','Seated leg curl',{ham:1,calf:.3},'b leg',.4,.45);
lift('legs','lyingcurl','Lying leg curl',{ham:1,calf:.3},'b leg',.4,.38);
lift('legs','hacksquat','Hack squat',{quad:1,glute:.5,add:.5},'half',.45,.8);
lift('legs','smithsquat','Smith machine squat',{quad:1,glute:1,add:.5,low:.3},'half',.5,.6);
lift('legs','hipthrust','Hip thrust machine',{glute:1,ham:.5},'b hip',.3,.9);
lift('legs','kickback','Glute kickback',{glute:1,ham:.5},'b hip',.4,.4,'lb sets side');
lift('legs','outer','Outer thigh machine',{abd:1},'f leg',.3,.6);
lift('legs','inner','Inner thigh machine',{add:1},'f inner',.3,.6);
lift('legs','standcalf','Standing calf raise',{calf:1},'b calf',.09,.8);
lift('legs','seatcalf','Seated calf raise',{calf:.6},'b calf',.08,.5);

lift('chest','chestpress','Chest press',{chest:1,tri:.5,delt:.5},'f chest',.4,.5);
lift('chest','incline','Incline chest press',{chest:1,delt:.5,tri:.5},'f chest',.4,.42);
lift('chest','pecdeck','Pec deck (chest fly)',{chest:1,delt:.3},'f chest',.45,.45);
lift('chest','crossover','Cable crossover',{chest:1,delt:.3},'f chest',.5,.3);
lift('chest','shoulder','Shoulder press',{delt:1,tri:.5},'f sho',.45,.38);
lift('chest','lateral','Lateral raise machine',{delt:1,trap:.3},'f side',.35,.22);
lift('chest','dips','Assisted dip',{chest:1,tri:1,delt:.5},'top',.35,.65,'help sets reps');

lift('back','lowback','Lower back extension',{low:1,glute:.5,ham:.3},'b low',.35,.6);
lift('back','pulldown','Lat pulldown',{lat:1,bi:.5,trap:.5},'b up',.5,.55);
lift('back','row','Seated row',{trap:1,lat:1,bi:.5,delt:.3},'b up',.45,.55);
lift('back','tbar','T-bar row',{trap:1,lat:1,bi:.5,low:.3},'b up',.4,.4);
lift('back','pullup','Assisted pull-up',{lat:1,bi:.5,trap:.5},'b up',.5,.6,'help sets reps');
lift('back','pullover','Pullover machine',{lat:1,chest:.5,tri:.3},'top',.6,.45);
lift('back','rearfly','Rear shoulder fly',{delt:1,trap:.5},'b sho',.45,.3);

lift('arms','curl','Biceps curl machine',{bi:1},'f arm',.4,.25);
lift('arms','cablecurl','Cable curl',{bi:1},'f arm',.45,.25);
lift('arms','triext','Triceps extension',{tri:1},'b arm',.35,.3);
lift('arms','pushdown','Triceps pushdown',{tri:1},'b arm',.4,.28);
lift('arms','seateddip','Seated dip machine',{tri:1,chest:.5,delt:.3},'b arm',.35,.6);

lift('core','crunch','Ab crunch machine',{abs:1,obl:.5},'f core',.3,.45);
lift('core','rotation','Torso rotation',{obl:1,abs:.5},'f core',.35,.4,'lb sets side');
lift('core','chair','Captain’s chair leg raise',{abs:1,obl:.5},'f core',.35,.35,'plus sets reps');

const BY=Object.fromEntries(M.map(m=>[m.id,m]));
/* The drawings have three parts to a shoulder (df front, ds side, dr rear) and two to a calf (calf upper, sol lower).
   m.on says which parts a machine lights up: 1 = main, less = helping. For pictures only, never for the numbers. */
const HEAD={shoulder:['df','ds'],airbike:['df','ds'],lateral:['ds'],row:['dr'],rearfly:['dr']};
for(const m of M){const top=Math.max(...Object.values(m.mus));m.on={};m.main=Object.keys(m.mus).filter(x=>m.mus[x]===top);
for(const x in m.mus){const w=m.mus[x]/top;
if(x==='delt')for(const p of HEAD[m.id]||['df'])m.on[p]=w;
else if(x!=='calf')m.on[x]=w;
else if(m.id==='seatcalf'){m.on.sol=1;m.on.calf=.5}
else{m.on.calf=w;if(m.calc||m.id==='standcalf')m.on.sol=m.calc?w:.5}}}
const part=(m,x)=>x!=='delt'?MUSCLE[x][0]:{df:'front shoulders',ds:'side shoulders',dr:'rear shoulders'}[(HEAD[m.id]||['df']).join()]||'shoulders';
const about=(m,x)=>x==='delt'&&{df:'Front of the shoulders. They lift your arms forward.',ds:'Sides of the shoulders. They lift your arms out to the sides.',dr:'Back of the shoulders. They pull your arms back.'}[(HEAD[m.id]||['df']).join()]||MUSCLE[x][2];
const RATE=.0023;          // a solid 3 x 10 grows the muscles it works by about 0.23%
const grow=v=>v<.25?2*v:Math.sqrt(Math.min(v,4)); // twice the work, 1.4 times the growth, with a ceiling; token efforts count for little
const SLOW=[1,.5,.25];     // growth after the first year, and after the third

/* One exercise. v = typed numbers in the order of m.f; me = {lb, sex, exp}; vol = work already done today per muscle,
   and gets this exercise added. Returns k calories, g grams of muscle, a = those grams by muscle. */
function work(m,v,me,vol={}){
const kg=me.lb*KG,a={};
if(m.calc){const r=m.calc(v,kg),g=r.k/100*r.c*SLOW[me.exp];let all=0;
for(const x in m.mus)all+=a[x]=m.mus[x]*MUSCLE[x][1];for(const x in a)a[x]*=g/all; // shared out by muscle size
return{...r,g,a}}
const [w,sets,reps]=v,sides=m.f[2]==='side'?2:1;
const load=m.f[0]==='help'?Math.max(kg-w*KG,0):m.f[0]==='plus'?w*KG+.35*kg:w*KG;
const min=sets*sides*(reps*4+80)/60;
const k=met(2.9,kg,min)+load*9.81*m.d*reps*sets*sides/.2/4184; // time under way, plus lifting at 20% efficiency: 3.5 METs on average, as in the Compendium
const usual=m.r*kg*(me.sex==='f'?.7:me.sex==='m'?1:.85)*[1,1.3,1.6][me.exp];
const done=sets*Math.min(reps,30)*load/(30*usual)*Math.min(1,load/usual/.35); // 1 = 3 x 10 at a usual weight; very light counts for less
const size=(kg/72)**(2/3)*(me.sex==='f'?.82:me.sex==='m'?1.06:1)*SLOW[me.exp];
let g=0;
for(const x in m.mus){const was=vol[x]||0;vol[x]=was+done*m.mus[x];g+=a[x]=MUSCLE[x][1]*1000*RATE*(grow(vol[x])-grow(was))*size}
return{k,g,a,done}}

const person=p=>({lb:p?.lb>0?+p.lb:170,sex:p?.sex==='m'||p?.sex==='f'?p.sex:'',exp:[0,1,2].includes(p?.exp)?p.exp:0});
/* A day's list of exercises: results by id, totals, sets, grams by muscle, and how lit up each part of the drawing is (0 to 1). */
function tally(list,me){
const vol={},by={},area={},lit={},heat={};let k=0,g=0,sets=0;
for(const e of list){const m=BY[e.m];if(!m)continue;
const r=by[e.id]=work(m,e.v,person(e.p||me),vol);k+=r.k;g+=r.g;
for(const x in r.a)area[x]=(area[x]||0)+r.a[x];
if(m.calc)for(const x in m.on)heat[x]=Math.max(heat[x]||0,.45*m.on[x]);
else{sets+=e.v[1];for(const x in m.on)lit[x]=(lit[x]||0)+r.done*m.on[x]}}
for(const x in lit)if(lit[x]>0)heat[x]=Math.max(heat[x]||0,Math.min(1,.25+.75*grow(lit[x])));
return{by,k,g,sets,area,heat,vol}}

/* Reads typed text: 4,200 is four thousand two hundred, 2,5 is two and a half. Blank gives NaN. */
const num=t=>{const s=String(t).trim();return s===''?NaN:Number(/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)?s.replaceAll(',',''):s.replace(',','.'))};
/* ok only when every number is there and in range. */
function read(m,text){
const v=text.map(num),miss=[],odd=[];
m.f.forEach((f,i)=>{const[l,,lo,hi]=FIELD[f];if(Number.isNaN(v[i]))(String(text[i]).trim()?odd:miss).push(l.replace(/ %|, 1 to 10/,'').toLowerCase());
else if(v[i]<lo||v[i]>hi)odd.push(l.replace(/ %|, 1 to 10/,'').toLowerCase())});
return{v,miss,odd,ok:!miss.length&&!odd.length}}