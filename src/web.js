/* ---------- as an app of its own: the Home Screen icon, sharing, new versions ---------- */
const alone=navigator.standalone===true||matchMedia('(display-mode:standalone)').matches; // opened from its icon
const phone=navigator.standalone===false&&navigator.maxTouchPoints>1; // an iPhone or iPad, in a browser
let offer=null; // Android's own way of adding it
function home(){const on=!alone&&(phone||!!offer&&matchMedia('(pointer:coarse)').matches);$('#home').hidden=$('#opt-home').hidden=!on;
$('#home span').textContent=phone?'Add this to your Home Screen first. What you log in the browser stays there.':'Add Muscle Museum to your Home Screen, so it opens like any other app.';
$('#home button').textContent=phone?'Show me':'Add it'}
home();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;home();update()});
addEventListener('appinstalled',()=>{offer=null;home();update()});
Object.assign(go,{
home(b){if(offer){offer.prompt();offer=null;home();update()}else go.pick(b)},
async share(){const url=new URL('./',location).href;
try{if(navigator.share)await navigator.share({title:'Muscle Museum',url});else{await navigator.clipboard.writeText(url);say('Link copied.')}}catch(e){if(e.name!=='AbortError')say(url)}}});
if(alone)navigator.storage?.persist?.().catch(()=>{}); // asks the browser never to clear the log to make room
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
