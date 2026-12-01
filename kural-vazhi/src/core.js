/* ───────────── helpers ───────────── */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const ta=s=>`<span lang="ta">${esc(s)}</span>`;
// escape, then mark every run of Tamil so it gets the Tamil font
const taWrap=s=>esc(s).replace(/[஀-௿]+(?:[ ,·\-–→+]+[஀-௿]+)*/g,m=>`<span lang="ta">${m}</span>`);
const DAY=864e5;
const pad2=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const svg=(p,f)=>`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" ${f?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}>${p}</svg>`;
const ICON={
 spk:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 check:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 flame:svg('<path d="M12 2.5c.8 3.6 4.6 5.3 4.6 9.8a4.6 4.6 0 0 1-9.2 0c0-2.4 1.3-3.8 2.3-4.8.3 1.8 1 2.7 1.9 3C11.2 8.4 11 5.6 12 2.5z"/>',1),
 bolt:svg('<path d="M13.2 2 4.5 13.5h6.4L10 22l9-11.6h-6.4z"/>',1),
 star:svg('<path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.5l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',1),
 book:svg('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'),
 leaf:svg('<path d="M4.5 20.5C4 11 9.5 4.6 20 3.5c-.6 10.6-6.7 16.6-15.5 17zM4.5 20.5 14 11M9 15.5h4M11.5 13V9"/>'),
 chat:svg('<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
 trophy:svg('<path d="M7 4h10v4.5a5 5 0 0 1-10 0zM7 6H4.5a3 3 0 0 0 3 4M17 6h2.5a3 3 0 0 1-3 4M12 13.5V17M8 21h8M9.5 17h5v4h-5z"/>'),
 x:svg('<path d="M6 6l12 12M18 6 6 18"/>'),
 heart:svg('<path d="M12 20.5s-7.2-4.4-9.2-8.9A5.1 5.1 0 0 1 12 6.4a5.1 5.1 0 0 1 9.2 5.2c-2 4.5-9.2 8.9-9.2 8.9z"/>',1),
 home:svg('<path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/>'),
 dumbbell:svg('<path d="M3.5 9.5v5M6.5 7v10M17.5 7v10M20.5 9.5v5M6.5 12h11"/>'),
 user:svg('<circle cx="12" cy="8.5" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>'),
 lock:svg('<rect x="5.5" y="10.5" width="13" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
 ear:svg('<path d="M8 9a4.5 4.5 0 1 1 9 0c0 3-3 3.5-3 6.5a3 3 0 0 1-5.5 1.6M10.5 9a2 2 0 0 1 4 0"/>'),
 cards:svg('<rect x="3.5" y="6" width="12" height="15" rx="2"/><path d="M8.5 3h10a2 2 0 0 1 2 2v13"/>'),
 redo:svg('<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/>'),
 target:svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>'),
 jump:svg('<path d="M12 20V6M6 11l6-6 6 6M5 21h14"/>'),
 pen:svg('<path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5zM13.5 7l3.5 3.5"/>'),
 search:svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20.5 20.5"/>')
};
const SPK=ICON.spk,CHECK=ICON.check;

/* ───────────── progress model ───────────── */
// done:  node completions  {id:{on,t,best?,n?}}  ids: b1..b7, k391, u3-L2, u3-R, sv-L1, st-tea
// words: spaced review per word {id:{s,d,t}}       miss: mistakes per exercise key {key:{n,t}}
// xp:    {YYYY-MM-DD:{deviceId:xp}} (per device so two devices add up instead of overwriting)
// ach:   achievements {id:{t}}
// kr:    the whole Kural {n:{s,b,d,t}}: s 1 read, 2 learned; b review strength, d next review
const LS='kural-vazhi:v1';
const emptyState=()=>({v:2,done:{},words:{},miss:{},xp:{},ach:{},kr:{}});
let state=emptyState();
let prefs={tr:'spoken',split:false,goal:20,sfx:true,auto:true,spk:true};
function migrate(s){
  if(!s||typeof s!=='object')return null;
  if(s.v===2)return{v:2,done:s.done||{},words:s.words||{},miss:s.miss||{},xp:s.xp||{},ach:s.ach||{},kr:s.kr||{}};
  const o=emptyState();
  for(const k in (s.done||{})){const d=s.done[k];if(d&&/^\d+$/.test(k))o.done['k'+k]={on:!!d.on,t:d.t||0}}
  for(const k in (s.basics||{})){const d=s.basics[k];if(d)o.done[k]=d}
  for(const k in (s.cards||{})){const c=s.cards[k];if(c)o.words[k]={s:c.b||0,d:c.d||0,t:c.t||0}}
  for(const k in (s.weak||{})){const w=s.weak[k];if(w)o.miss[k]=w}
  return o;
}
try{const s=migrate(JSON.parse(localStorage.getItem(LS)||'null'));if(s)state=s}catch(e){}
try{const p=JSON.parse(localStorage.getItem(LS+':prefs')||'null');if(p&&typeof p==='object')Object.assign(prefs,p)}catch(e){}
let DEV='d'+Math.random().toString(36).slice(2,9);
try{const d=localStorage.getItem('kural-vazhi:dev');if(d)DEV=d;else localStorage.setItem('kural-vazhi:dev',DEV)}catch(e){}
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify(state))}catch(e){}}
function savePrefs(){try{localStorage.setItem(LS+':prefs',JSON.stringify(prefs))}catch(e){}}
function persist(){saveLocal();queueRemote()}

const nodeDone=id=>!!(state.done[id]&&state.done[id].on);
const isDone=n=>nodeDone('k'+n);
function markNode(id,on,extra){const o=state.done[id]||{};state.done[id]=Object.assign({},o,{on:!!on,t:Date.now()},extra||{});persist()}

function addXP(n){if(!n)return;const d=dayKey(),day=state.xp[d]||(state.xp[d]={});day[DEV]=(day[DEV]||0)+n;persist()}
function xpOn(d){const o=state.xp[d];let s=0;if(o)for(const k in o)if(typeof o[k]==='number')s+=o[k];return s}
const xpToday=()=>xpOn(dayKey());
const totalXP=()=>Object.keys(state.xp).reduce((a,d)=>a+xpOn(d),0);
function streak(){let n=0;const d=new Date();if(!xpOn(dayKey(d)))d.setDate(d.getDate()-1);while(xpOn(dayKey(d))>0){n++;d.setDate(d.getDate()-1)}return n}
function bestStreak(){const days=Object.keys(state.xp).filter(d=>xpOn(d)>0).sort();let best=0,run=0,prev=null;for(const d of days){const t=new Date(d+'T12:00:00');run=prev&&Math.round((t-prev)/DAY)===1?run+1:1;best=Math.max(best,run);prev=t}return best}

// spaced review: strength 0–6, next review after STEPS[s] days
const STEPS=[0,1,2,4,8,16,32];
function seeWord(id,ok){
  const now=Date.now(),o=state.words[id];let s=o?o.s:0;
  s=ok?Math.min(6,s+1):Math.max(0,s-2);
  state.words[id]={s,d:now+(ok?STEPS[s]*DAY:0),t:now};
}
const wordsLearned=()=>Object.keys(state.words).length;
function noteMiss(key,ok){
  if(!key)return;const o=state.miss[key],n=o?o.n:0,nn=ok?Math.max(0,n-1):Math.min(4,n+2);
  if(!o&&ok)return;if(o&&nn===n)return;state.miss[key]={n:nn,t:Date.now()};
}
const missKeys=()=>Object.keys(state.miss).filter(k=>state.miss[k]&&state.miss[k].n>0).sort((a,b)=>state.miss[b].n-state.miss[a].n);

/* ───────────── achievements ───────────── */
const ACH=[
 {id:'first',ta:'முதல் அடி',en:'First step',d:'Finish your first lesson.',test:()=>lessonsDone()>=1},
 {id:'script',ta:'எழுத்தறிவு',en:'Script reader',d:'Finish the Read Tamil section.',test:()=>sectionDone(0)},
 {id:'kural1',ta:'முதல் குறள்',en:'First kural',d:'Learn your first kural.',test:()=>kuralsDone()>=1},
 {id:'kural10',ta:'பத்துக் குறள்',en:'Ten kurals',d:'Learn ten kurals.',test:()=>kuralsDone()>=10},
 {id:'kural20',ta:'இருபது குறள்',en:'All twenty',d:'Learn every kural in the course.',test:()=>kuralsDone()>=LESSONS.length},
 {id:'words50',ta:'ஐம்பது சொற்கள்',en:'50 words',d:'Learn 50 words.',test:()=>wordsLearned()>=50},
 {id:'words200',ta:'இருநூறு சொற்கள்',en:'200 words',d:'Learn 200 words.',test:()=>wordsLearned()>=200},
 {id:'perfect',ta:'பிழையின்றி',en:'Flawless',d:'Finish a lesson with no mistakes.',test:c=>!!(c&&c.perfect)},
 {id:'unit',ta:'அலகு முடிந்தது',en:'Unit complete',d:'Pass a unit review.',test:()=>Object.keys(state.done).some(k=>/-R$/.test(k)&&nodeDone(k))},
 {id:'story',ta:'கதை கேட்பவர்',en:'Story listener',d:'Finish a story.',test:()=>storiesDone()>=1},
 {id:'stories',ta:'கதைசொல்லி',en:'Every story',d:'Finish every story.',test:()=>storiesDone()>=STORIES.length},
 {id:'streak3',ta:'மூன்று நாள்',en:'3-day streak',d:'Practise three days in a row.',test:()=>streak()>=3},
 {id:'streak7',ta:'ஒரு வாரம்',en:'Week streak',d:'Practise seven days in a row.',test:()=>streak()>=7},
 {id:'streak30',ta:'ஒரு மாதம்',en:'Month streak',d:'Practise thirty days in a row.',test:()=>streak()>=30},
 {id:'xp500',ta:'ஐந்நூறு',en:'500 XP',d:'Earn 500 XP.',test:()=>totalXP()>=500},
 {id:'xp2000',ta:'இரண்டாயிரம்',en:'2,000 XP',d:'Earn 2,000 XP.',test:()=>totalXP()>=2000},
 {id:'course',ta:'குறள் வழி',en:'The whole path',d:'Finish every node on the path.',test:()=>courseDone()},
 {id:'krch',ta:'முதல் அதிகாரம்',en:'First chapter',d:'Read all ten kurals of a chapter.',test:()=>chaptersRead()>=1},
 {id:'kr100',ta:'நூறு குறள்',en:'A hundred kurals',d:'Read 100 kurals.',test:()=>kuralsRead()>=100},
 {id:'krlearn25',ta:'மனப்பாடம்',en:'Learned by heart',d:'Learn 25 kurals in chapter practice.',test:()=>kuralsHeart()>=25},
 {id:'krpal0',ta:'அறத்துப்பால்',en:'Book of Virtue',d:'Read all 380 kurals on virtue.',test:()=>palRead(0)>=380},
 {id:'krpal1',ta:'பொருட்பால்',en:'Book of Wealth',d:'Read all 700 kurals on wealth.',test:()=>palRead(1)>=700},
 {id:'krpal2',ta:'காமத்துப்பால்',en:'Book of Love',d:'Read all 250 kurals on love.',test:()=>palRead(2)>=250},
 {id:'krall',ta:'முப்பால்',en:'The whole Kural',d:'Read all 1,330 kurals.',test:()=>kuralsRead()>=K_N}
];
function checkAch(ctx){
  const got=[];
  for(const a of ACH){if(state.ach[a.id])continue;let ok=false;try{ok=a.test(ctx)}catch(e){}if(ok){state.ach[a.id]={t:Date.now()};got.push(a)}}
  if(got.length)persist();
  return got;
}

/* ───────────── runtime capabilities (optional) ───────────── */
const use=n=>(window.claude&&typeof window.claude.use==='function')?window.claude.use(n).catch(()=>null):Promise.resolve(null);
let remote=null,rTimer=null,rBusy=false,rAgain=false;
const SYNC_F=['done','words','miss','xp','ach','kr'];
function setSaveNote(where){const el=$('#saveNote');if(el)el.textContent=where==='account'?'Your progress syncs to your Claude account, so it follows you across devices.':'Your progress is saved in this browser.'}
function mergeRemote(r){
  r=migrate(r);if(!r)return false;let ch=false;
  for(const f of ['done','words','miss','ach','kr']){const src=r[f]||{};for(const k in src){const a=state[f][k],b=src[k];if(b&&(!a||(b.t||0)>(a.t||0))){state[f][k]=b;ch=true}}}
  for(const d in (r.xp||{})){const src=r.xp[d]||{},dst=state.xp[d]||(state.xp[d]={});for(const k in src)if(typeof src[k]==='number'&&(dst[k]||0)<src[k]){dst[k]=src[k];ch=true}}
  return ch;
}
async function initRemote(){
  const [db,user]=await Promise.all([use('db'),use('user')]);
  if(!db||!user)return;
  let id=null;try{id=await user.id()}catch(e){}
  if(!id)return;
  let ref;try{ref=db.doc('data/users/'+id+'/progress')}catch(e){return}
  try{
    const snap=await ref.get();
    remote=ref;setSaveNote('account');
    const body=()=>JSON.stringify(SYNC_F.map(f=>state[f]));
    let before=null;
    if(snap.exists){const r=migrate(snap.data()||{})||{};before=JSON.stringify(SYNC_F.map(f=>r[f]||{}));if(mergeRemote(snap.data()||{})){saveLocal();if(!SES)render(false);else refreshTop()}}
    const empty=SYNC_F.every(f=>!Object.keys(state[f]).length);
    if(body()!==before&&!(before===null&&empty))queueRemote();
  }catch(e){}
}
function queueRemote(){if(!remote)return;clearTimeout(rTimer);rTimer=setTimeout(flushRemote,1200)}
async function flushRemote(){
  if(!remote)return;
  if(rBusy){rAgain=true;return}
  rBusy=true;
  try{await remote.set({v:2,done:state.done,words:state.words,miss:state.miss,xp:state.xp,ach:state.ach,kr:state.kr})}
  catch(e){if(e&&(e.code==='invalid_argument'||e.code==='revoked'||e.code==='not_granted')){remote=null;setSaveNote('local')}}
  rBusy=false;
  if(rAgain){rAgain=false;flushRemote()}
}

// speech: Claude's voice where it reads Tamil, else a Tamil voice installed on the device
let tts=null,ttsTa=false,bVoice=null,speech=null;
function decideSpeech(){speech=(tts&&ttsTa)?'tts':bVoice?'browser':tts?'tts':null;document.body.classList.toggle('no-speech',!speech)}
async function initSpeech(){
  try{
    if('speechSynthesis' in window){
      const pickV=()=>{const v=speechSynthesis.getVoices().find(v=>/^ta/i.test(v.lang));if(v&&!bVoice){bVoice=v;decideSpeech()}};
      pickV();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',pickV);
    }
  }catch(e){}
  tts=await use('tts');
  if(tts){let langs;try{langs=tts.languages?await tts.languages():undefined}catch(e){langs=undefined}ttsTa=!langs||langs.some(l=>/^ta/i.test(l))}
  decideSpeech();
}
function say(text,slow){
  text=String(text).replace(/\|/g,'').replace(/(^|\s)-|-(?=\s|$)/g,'$1').trim();
  if(!text||!speech)return;
  const rate=slow?0.7:0.88;
  if(speech==='tts'){
    tts.speak(text,{language:'ta',rate}).catch(e=>{if(e&&(e.code==='not_granted'||e.code==='unavailable')){tts=null;speech=bVoice?'browser':null;document.body.classList.toggle('no-speech',!speech)}});
  }else{
    try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=bVoice;u.lang=bVoice.lang;u.rate=rate;speechSynthesis.speak(u)}catch(e){}
  }
}
let sample=null;
use('sample').then(s=>{sample=s;document.body.classList.toggle('has-ask',!!s)});

// sound effects, synthesised so nothing has to load; only ever played after a tap
let actx=null;
function tone(seq){
  if(!prefs.sfx)return;
  try{
    actx=actx||new (window.AudioContext||window.webkitAudioContext)();
    const t0=actx.currentTime+.01;
    for(const [f,st,du,type,vol] of seq){
      const o=actx.createOscillator(),g=actx.createGain();o.type=type||'sine';o.frequency.value=f;
      g.gain.setValueAtTime(0,t0+st);g.gain.linearRampToValueAtTime(vol||.1,t0+st+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+st+du);
      o.connect(g);g.connect(actx.destination);o.start(t0+st);o.stop(t0+st+du+.03);
    }
  }catch(e){}
}
const SFX={
  ok:()=>tone([[660,0,.12],[990,.09,.22]]),
  bad:()=>tone([[196,0,.2,'triangle',.12],[147,.11,.26,'triangle',.1]]),
  done:()=>tone([[523,0,.16],[659,.12,.16],[784,.24,.16],[1047,.36,.42]]),
  tap:()=>tone([[520,0,.05,'sine',.04]])
};

/* ───────────── course content registry ───────────── */
const WORDS=[],WBY={},SENTS=[],SBY={},UBY={};
(function(){
  const firstTa={};
  UNITS.forEach((u,ui)=>{
    u.idx=ui;UBY[u.id]=u;
    u.words.forEach(([t,en,sp,pic],i)=>{
      const alts=en.split('|'),w={id:u.id+':'+i,unit:u.id,ta:t,en:alts[0],alts,sp:sp||'',pic:pic||'',i};
      w.sid=firstTa[t]?firstTa[t].id:w.id;if(!firstTa[t])firstTa[t]=w;
      WORDS.push(w);WBY[w.id]=w;
    });
    u.sents.forEach(([t,en,sp],i)=>{const alts=en.split('|'),s={id:u.id+':s'+i,unit:u.id,ta:t,en:alts[0],alts,sp:sp||'',i};SENTS.push(s);SBY[s.id]=s});
  });
})();
const unitWords=u=>WORDS.filter(w=>w.unit===u.id);
const unitSents=u=>SENTS.filter(s=>s.unit===u.id);
