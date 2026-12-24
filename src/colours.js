/* Colours. One base colour makes a whole theme, light and dark; this runs first so the page never flashes the wrong one. */
const THEMES={__proto__:null,orange:['Orange','#ff5a30'],red:['Red','#f5565f'],pink:['Pink','#ff74ac'],purple:['Purple','#a585ff'],blue:['Blue','#4c9dff'],
sky:['Sky','#52cdf6'],teal:['Teal','#22c1b1'],green:['Green','#45c964'],lime:['Lime','#b8e22c'],gold:['Gold','#ffc224'],
wine:['Wine','#8c2444'],navy:['Navy','#243c7c'],graphite:['Graphite','#34373d'],marble:['Marble','#e5e0d6']};
const START='blue'; // the main colour until one is picked; with it goes the first of its PAIRS
// The second colour marks the muscles worked and the days trained. Any of these goes with any main colour; PAIRS says which suit it best, best first.
const SECOND={__proto__:null,yellow:['Yellow','#ffe14d'],gold:['Gold','#ffcc02'],white:['White','#ffffff'],mint:['Mint','#8ff0c8'],lime:['Lime','#c8f03c'],sky:['Sky','#8fd8ff'],blue:['Blue','#2a5bff'],navy:['Navy','#14224f'],
purple:['Purple','#6f3ff0'],lilac:['Lilac','#cdb8ff'],pink:['Pink','#ffa3d1'],berry:['Berry','#d81b72'],red:['Red','#e5322d'],orange:['Orange','#ff8b1f'],black:['Black','#15130f']};
const PAIRS={orange:'yellow white navy sky mint',red:'yellow white navy mint sky',pink:'yellow white navy lime purple',purple:'yellow lime white mint pink',blue:'gold white yellow orange navy',
sky:'yellow white navy berry orange',teal:'yellow white navy orange pink',green:'yellow white navy berry purple',lime:'navy berry purple blue white',gold:'red navy purple blue berry',
wine:'yellow pink white mint sky',navy:'yellow orange white sky pink',graphite:'white yellow orange lime sky',marble:'red navy blue purple orange'};
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4,rgbOf=h=>[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255));
const lab=h=>{const[r,g,b]=rgbOf(h),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const hexOf=(L,a,b)=>{for(;;){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3,
v=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
if(Math.hypot(a,b)<.004||v.every(x=>x>-.002&&x<1.002))return'#'+v.map(x=>{x=Math.min(1,Math.max(0,x));return Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055)).toString(16).padStart(2,'0')}).join('');
a*=.97;b*=.97}}; // too strong for a screen: soften it until it fits
const mix=(x,y,p)=>{const a=lab(x),b=lab(y);return hexOf(...a.map((v,i)=>v*p+b[i]*(1-p)))};
const lum=h=>{const[r,g,b]=rgbOf(h);return .2126*r+.7152*g+.0722*b},contrast=(x,y)=>{const a=lum(x)+.05,b=lum(y)+.05;return a>b?a/b:b/a};
const HEX=/^#[0-9a-f]{6}$/i,far=(x,y)=>{const a=lab(x),b=lab(y);return Math.hypot(...a.map((v,i)=>v-b[i]))};
const suits=base=>PAIRS[Object.keys(THEMES).sort((x,y)=>far(THEMES[x][1],base)-far(THEMES[y][1],base))[0]].split(' '); // for a colour of your own: as for the nearest theme
function look(base,dark,second=SECOND[suits(base)[0]][1]){
const[l0,a0,b0]=lab(base),c=Math.hypot(a0,b0),grey=c<.035,ca=c?a0/c:0,cb=c?b0/c:0,hue=(Math.atan2(b0,a0)*180/Math.PI+360)%360;
const col=(L,C)=>hexOf(L,C*ca,C*cb),n=(L,C)=>col(L,grey?0:C); // n: greys that lean towards the theme
let l=dark?Math.min(.82,Math.max(.36,l0*.94)):Math.min(.88,Math.max(.3,l0)),field=col(l,c);
const light=contrast(field,'#ffffff')<contrast(field,n(.17,.03)),on=light?n(.17,.03):'#ffffff',s=light?-1:1; // light: dark words on the coloured band
while(contrast(field,on)<4.7)field=col(l-=s*.01,c);
/* The second colour stays as picked; what is around it makes room. The resting body is a shade darker than a light band, or lighter
   than a dark one; if the second colour would get lost on that, a stronger shade, or the other way. An empty day works the same. */
const near=(p,xs)=>Math.min(...xs.map(x=>far(p,x))),pick=(p,sets)=>sets.find(x=>near(p,x)>=.16)||sets.sort((x,y)=>near(p,y)-near(p,x))[0];
const shades=(...list)=>list.map(([m,f,k])=>[col(l+m,c*k),col(l+f,c*(1+k)/2)]).filter(([m,f])=>far(m,f)>=.045&&far(f,field)>=.045);
const[mus,fig]=pick(second,light?shades([-.15,-.075,1],[-.25,-.13,1],[.13,.065,.55]):shades([.17,.075,1],[.28,.14,.9],[-.13,-.07,1]));
const[l2,a2,b2]=lab(second),seen=p=>Math.min(near(p,[mus,fig]),far(p,field)*1.6);
let pin=second,best=seen(pin);
for(let i=1;best<.16&&i<90;i++)for(const x of[l2+i*.01,l2-i*.01])if(x>.12&&x<1){const p=hexOf(x,a2,b2),q=seen(p);if(q>best){best=q;pin=p}if(best>=.16)break} // almost the main colour itself: a little lighter or darker
const[cell]=pick(pin,(light?[[.11,.62],[-.09,.9],[.05,.5],[.2,.35]]:[[-.16,1],[.1,.9],[-.08,.5],[-.25,.6]]).map(([d,k])=>[col(Math.max(.16,l+d),c*k)]).filter(([x])=>contrast(x,on)>=4.5&&far(x,field)>=.045));
const pen=contrast(pin,'#ffffff')>=3.9?'#ffffff':contrast(pin,n(.17,.03))>=4.5?n(.17,.03):'#000000'; // the date on a day trained
const tone=dark?n(.47,.02):n(.785,.014);let h=dark?Math.max(.7,Math.min(.86,l0)):Math.min(.645,Math.max(.4,l0)),hot=grey?(dark?'#f4f5f7':'#17191c'):col(h,Math.max(c,.12));
while(far(hot,tone)<.18)hot=col(h+=dark?.01:-.01,Math.max(c,.12));
const soft=dark?l<.45:l>.79&&c<.13; // too close to the page for a button
return{field,on,flip:light?'#ffffff':n(.17,.03),black:n(.17,.03),cell,fig,mus,pin,pen,
bg:dark?n(.155,.012):'#ffffff',ink:dark?n(.955,.01):n(.2,.02),go:soft?dark?n(.955,.01):n(.2,.02):field,'go-ink':soft?dark?n(.155,.012):'#ffffff':on,mute:dark?n(.73,.018):n(.46,.022),line:dark?n(.3,.014):n(.9,.009),well:dark?n(.215,.014):n(.963,.007),
plate:dark?n(.275,.016):n(.21,.018),'plate-ink':n(.97,.01),'plate-mute':n(.82,.015),flesh:dark?n(.385,.018):n(.885,.009),tone,hot,warm:mix(hot,tone,dark?.5:.46)}}
// The logo is one colour. Not chosen: white, or black on the few main colours so light that white would fade.
const LOGO={__proto__:null,white:1,black:1,second:1},logoOf=w=>LOGO[w.logo]?w.logo:contrast(mainOf(w),'#ffffff')<1.7?'black':'white';
const LOOK='gym-machine-log-look';
let worn={};try{worn=JSON.parse(localStorage.getItem(LOOK))||{}}catch{}
const mainOf=w=>w.theme==='own'&&HEX.test(w.tint)?w.tint:(THEMES[w.theme]||THEMES[START])[1];
const secondOf=w=>w.second==='own'&&HEX.test(w.tint2)?w.tint2:SECOND[w.second]?.[1]; // undefined = the best match for the main colour
function wear(w=worn){worn=w;
const r=document.documentElement,t=r.dataset.theme,dark=w.mode==='dark'||w.mode!=='light'&&(t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches);
const v=look(mainOf(w),dark,secondOf(w));
for(const k in v)r.style.setProperty('--'+k,v[k]);r.style.setProperty('--logo',{white:'#ffffff',black:v.black,second:v.pin}[logoOf(w)]);r.style.colorScheme=dark?'dark':'light'/*[web]*/;document.querySelector('meta[name=theme-color]').content=v.field/*[/]*/}
if(typeof document!=='undefined'){wear();
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>wear());
new MutationObserver(()=>wear()).observe(document.documentElement,{attributeFilter:['data-theme']})}
