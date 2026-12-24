/* ---------- as an app of its own: the Home Screen icon, sharing, new versions ---------- */
const alone=navigator.standalone===true||matchMedia('(display-mode:standalone)').matches; // opened from its icon
const phone=navigator.standalone===false&&navigator.maxTouchPoints>1; // an iPhone or iPad, in a browser
let offer=null; // Android's own way of adding it
function home(){const on=!alone&&(phone||!!offer&&matchMedia('(pointer:coarse)').matches);$('#home').hidden=$('#opt-home').hidden=!on;
$('#home span').textContent=phone?'Add this to your Home Screen first. What you log in the browser stays there.':'Add Muscle Museum to your Home Screen, so it opens like any other app.';
$('#home button').textContent=phone?'Show me':'Add it'}
home();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;home();update();if(use.open)leafed(leaf)});
addEventListener('appinstalled',()=>{offer=null;home();update()});
Object.assign(go,{
home(b){if(offer){offer.prompt();offer=null;home();update()}else go.pick(b)},
async share(){const url=new URL('./',location).href;
try{if(navigator.share)await navigator.share({title:'Muscle Museum',url});else{await navigator.clipboard.writeText(url);say('Link copied.')}}catch(e){if(e.name!=='AbortError')say(url)}}});
if(alone)navigator.storage?.persist?.().catch(()=>{}); // asks the browser never to clear the log to make room
/* how to use: five pages with pictures. They come up by themselves the first time the app is opened; after that they are in Settings */
const SEEN='gym-machine-log-seen',use=$('#p-use'),pages=$('#pages'),leaves=[...pages.children];
let leaf=0,aim=0,came=0,wide=0,settle=0; // the page on the screen, the one it is on its way to, and since when it is there
const brandNew=()=>!barred&&stored(SEEN)===null&&!server.prefs&&!Object.keys(server.days).length&&!queue.length;
function guide(now){const dark=document.documentElement.style.colorScheme==='dark';
leaves.forEach((x,i)=>x.querySelector('img').src=`guide/${i+1}-${dark?'dark':'light'}.webp`);
$('#hi').hidden=phone;$('#hi-web').hidden=!phone; // an iPhone keeps what is put in here apart from the app on its Home Screen
use.classList.toggle('now',!!now);leafed(0);use.showModal();pages.scrollLeft=aim=0;wide=pages.clientWidth;leaves[0].querySelector('h2').focus()}
function leafed(n){const last=n===leaves.length-1;if(n!==leaf)came=performance.now();leaf=n;
leaves.forEach((x,i)=>x.setAttribute('aria-hidden',i!==n));$$('.dots i').forEach((x,i)=>x.classList.toggle('on',i===n));
$('#leaf').textContent=`Page ${n+1} of ${leaves.length}`;$('.prev').hidden=!n;$('.skip').textContent=use.classList.contains('now')&&!last?'Skip':'Close';
$('#p-use .cta').textContent=!last?'Next':!$('#opt-home').hidden?'Add to Home Screen':prefs.lb?'Done':'Enter your info'}
const leafTo=n=>{aim=Math.min(leaves.length-1,Math.max(0,n));pages.scrollTo({left:aim*pages.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
Object.assign(go,{use(){guide()},
leaf(b){const n=+b.dataset.n;if(n<0||leaf<leaves.length-1)return leafTo(aim+n);
if(performance.now()-came<400)return; // the second half of a double tap on Next
shut();if(!$('#opt-home').hidden)return go.home($('#opt-home'));
if(!prefs.lb){tab('set',true);$('#v-lb').closest('section').scrollIntoView()}}});
pages.addEventListener('scroll',()=>{const n=Math.min(leaves.length-1,Math.max(0,Math.round(pages.scrollLeft/(pages.clientWidth||1))));if(n!==leaf&&use.open)leafed(n);clearTimeout(settle);settle=setTimeout(()=>aim=leaf,140)},{passive:true});
use.addEventListener('keydown',e=>{const n={ArrowRight:1,ArrowLeft:-1}[e.key];if(n){e.preventDefault();leafTo(aim+n)}});
use.addEventListener('close',()=>{try{localStorage.setItem(SEEN,'1')}catch{}});
addEventListener('resize',()=>{if(use.open&&wide!==pages.clientWidth){wide=pages.clientWidth;pages.scrollLeft=leaf*wide}}); // the phone was turned
/* sw.js keeps the app on the phone. A newer version is fetched in the background and shows the next time the app is opened */
const sw=navigator.serviceWorker;
if(sw){let known=!!sw.controller,newer=false,asked=Date.now();
sw.addEventListener('controllerchange',()=>{newer=known;known=true});
sw.register('sw.js').then(r=>r.update()).catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;
if(newer&&!$('dialog[open]'))return location.reload();
if(Date.now()-asked>18e5){asked=Date.now();sw.getRegistration().then(r=>r?.update()).catch(()=>{})}})}
/* what an iPhone shows while the app opens from its icon: the logo on black. It is taken when the icon is added, and has to be exactly the size of the screen */
if(phone){const r=devicePixelRatio,[w,h]=[screen.width,screen.height].sort((a,b)=>a-b),c=document.createElement('canvas'),x=c.getContext('2d'),i=new Image(),s=Math.round(112*r);
i.onload=()=>{c.width=w*r;c.height=h*r;x.fillStyle='#0b0d12';x.fillRect(0,0,c.width,c.height);if(x.roundRect){x.beginPath();x.roundRect((c.width-s)/2,(c.height-s)/2,s,s,s*.225);x.clip()}x.drawImage(i,(c.width-s)/2,(c.height-s)/2,s,s);
const l=document.createElement('link');l.rel='apple-touch-startup-image';l.href=c.toDataURL('image/png');document.head.append(l)};
i.src='icons/icon-512.png'}
