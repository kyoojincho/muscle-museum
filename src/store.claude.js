/* ---------- where the log is kept: in the account of whoever opens the app in Claude ---------- */
const SAY={slow:'Still connecting to your saved log. You can add exercises now and they’ll be saved once it connects.',retry:'Your latest changes aren’t saved to your account yet. The app keeps trying.',
local:'Saving on this device only. Open the app while signed in to Claude to keep your log everywhere.',lost:'Lost the connection to your saved log. Reopen the app to reconnect. New entries wait on this phone until then.',full:'Your log is out of storage space, so new entries are only on this phone.'};
function link(s){if(state===s)return;state=s;$('#note').hidden=!SAY[s];$('#note').textContent=(SAY[s]||'')+(SAY[s]&&!kept?' This phone can’t keep them either, so leave the app open.':'');update()}
async function connect(){
const slow=setTimeout(()=>{if(!(ready.prefs&&ready.days))link('slow')},10000);
try{const use=window.claude.use,[d,u]=await Promise.all([use('db'),use('user')]),id=await u.id();if(!d||!id)throw 0;db=d;base='data/users/'+id}
catch{clearTimeout(slow);return link('local')}
const got=(k,s)=>{if(!s.metadata.fromCache)ready[k]=true;if(ready.prefs&&ready.days){clearTimeout(slow);if(state!=='retry'||!queue.length)link('ok')}update();flush()};
const lost=()=>{clearTimeout(slow);link('lost')};
db.doc(base+'/prefs').onSnapshot(s=>{server.prefs=s.exists?s.data():null;got('prefs',s)},lost);
db.collection(base+'/log/days').orderBy('date','desc').limit(1000).onSnapshot(q=>{server.days={};for(const s of q.docs){const b=s.data();server.days[b.date]=b}got('days',q)},lost);
flush()}
