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
 arrow:svg('<path d="M4 12h15m-6-6 6 6-6 6"/>'),
 down:svg('<path d="m6 9 6 6 6-6"/>'),
 bookmark:svg('<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/>'),
 spk:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 check:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 star:svg('<path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.5l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',1),
 book:svg('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'),
 leaf:svg('<path d="M4.5 20.5C4 11 9.5 4.6 20 3.5c-.6 10.6-6.7 16.6-15.5 17zM4.5 20.5 14 11M9 15.5h4M11.5 13V9"/>'),
 x:svg('<path d="M6 6l12 12M18 6 6 18"/>'),
 lock:svg('<rect x="5.5" y="10.5" width="13" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
 redo:svg('<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/>'),
 target:svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>'),
 search:svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20.5 20.5"/>'),
 sit:svg('<circle cx="12" cy="5" r="2.2"/><path d="M12 7.6v4.6M7.2 10.4l4.8 1.8 4.8-1.8M4.5 18.2c2.6-2 4.8-2.9 7.5-2.9s4.9.9 7.5 2.9M3.5 20.6h17"/>'),
 path:svg('<circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="5.5" r="2"/><path d="M8 18.5h6a3.4 3.4 0 0 0 0-6.8h-4a3.4 3.4 0 0 1 0-6.2h6"/>'),
 chart:svg('<path d="M5.5 20v-6.5M12 20V5.5M18.5 20V10M3 20.5h18"/>'),
 mic:svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
 eye:svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
 timer:svg('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/>'),
 back:svg('<path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
 pearl:svg('<circle cx="12" cy="12" r="7.5"/><circle cx="9.6" cy="9.6" r="1.7" fill="currentColor" stroke="none"/>')
};
const SPK=ICON.spk,CHECK=ICON.check;

/* ───────────── progress model (version 3) ─────────────
   kr:   each kural {p,b,d,r,t}. p: 1 heard (Shravana), 2 tested (Manana), 3 internalising (Nididhyasana).
         b: review strength 0–8, d: next review, r: spaced recalls passed. Strength 5 or more counts as assimilated.
   wd:   your own word deck {id:{ta,g,n,b,d,t,x?,pat?}}: ta the word, g your gloss, n the kural it came from, x removed.
   done: finished lessons {id:{on,t,skip?}}: s1..s5 sound, k<n> worked kurals, p1..p6 patterns.
   miss: questions you missed {key:{n,t}}, which come back in review.
   log:  {YYYY-MM-DD:{device:{f,i,l,o,u,n,w}}}: seconds of focus (f) and per strand (i input, l study, o output, u fluency),
         sittings (n) and returns from a wandering mind (w). Kept per device so two devices add up.
   aud:  assimilation audits {id:{t,pass,score,...}}.  gap: what the last teach-back showed you missed.
   anc:  your anchor chapter.  pick: a lesson you chose as the next pearl.
   saved: bookmarked kurals {n:{on,t}}. Keep removals so another device won't revive them.
   legacy: the record from the earlier course, kept untouched. */
const LS='kural-vazhi:v1';
const emptyState=()=>({v:3,replacedAt:0,kr:{},wd:{},snd:{},acc:{},done:{},miss:{},log:{},aud:{},saved:{},gap:{t:0,items:[]},anc:{c:0,t:0},pick:{t:0}});
let state=emptyState();
let prefs={tr:'spoken',len:'std',breath:'46',hideEn:true,taOnly:false,sfx:true,auto:true,aiFree:false,split:false,noListenUntil:0,libPal:null,lastRead:null,welcomed:false,v3seen:false,theme:'auto',noGuide:false};
function migrate(s){
  if(!s||typeof s!=='object'||Array.isArray(s)||s.v!=null&&![1,2,3].includes(s.v))return null;
  if(s.v===3){
    const o=emptyState();
    for(const k in o)if(typeof o[k]==='object'&&s[k]!=null)o[k]=s[k];
    o.replacedAt=s.replacedAt??0;
    if(s.legacy)o.legacy=s.legacy;
    return o;
  }
  const o=emptyState(),now=Date.now(),done={},kr=s.kr||{};
  // the first format kept kural lessons under their number
  for(const k in (s.done||{})){const d=s.done[k];if(d)done[/^\d+$/.test(k)?'k'+k:k]=d}
  for(const k in kr){const x=kr[k];if(!x)continue;o.kr[k]=x.s>=2?{p:3,b:Math.max(1,x.b||1),d:x.d||now,r:0,t:x.t||now}:{p:x.s>=1?1:0,b:0,t:x.t||now}}
  for(const k in done){const d=done[k];if(!d||!d.on||!/^k\d+$/.test(k))continue;const n=+k.slice(1);if(!BY_N[n])continue;
    o.done[k]={on:true,t:d.t||now};if((o.kr[n]||{}).p!==3)o.kr[n]={p:3,b:1,d:now,r:0,t:now}}
  const ws=Object.assign({},s.cards||{},s.words||{});
  for(const id in ws){const c=CARD_WORDS.find(x=>x.id===id);if(!c)continue;const w=ws[id]||{};o.wd['w:'+c.t]={ta:c.t,g:c.gs[0],n:c.L.n,b:Math.min(8,w.s||w.b||0),d:w.d||now,t:w.t||now}}
  for(const k in (s.miss||{}))if(/^kq:/.test(k))o.miss[k]=s.miss[k];
  if(Object.keys(s).length)o.legacy=s;
  return o;
}
let migrated=false,unreadable=false,writeFailed=false;
try{const p=JSON.parse(localStorage.getItem(LS+':prefs')||'null');if(p&&typeof p==='object')Object.assign(prefs,p)}catch(e){}
let DEV='d'+Math.random().toString(36).slice(2,9);
try{const d=localStorage.getItem('kural-vazhi:dev');if(d)DEV=d;else localStorage.setItem('kural-vazhi:dev',DEV)}catch(e){}
function savePrefs(){try{localStorage.setItem(LS+':prefs',JSON.stringify(prefs))}catch(e){}}
function persist(){saveLocal();queueRemote()}

const nodeDone=id=>!!(state.done[id]&&state.done[id].on);
function markNode(id,on,extra){const o=state.done[id]||{};state.done[id]=Object.assign({},o,{on:!!on,t:Date.now()},extra||{});persist()}
// time and attention, per day and device
function logAdd(o){const d=dayKey(),day=state.log[d]||(state.log[d]={}),me=day[DEV]||(day[DEV]={});for(const k in o)if(o[k])me[k]=Math.round((me[k]||0)+o[k]);persist()}
function logOn(d){const o={f:0,i:0,l:0,o:0,u:0,n:0,w:0},day=state.log[d];if(day)for(const dev in day){const x=day[dev]||{};for(const k in x)if(typeof x[k]==='number')o[k]=(o[k]||0)+x[k]}return o}
const minsOn=d=>Math.round(logOn(d).f/60);

function noteMiss(key,ok){
  if(!key)return;const o=state.miss[key],n=o?o.n:0,nn=ok?Math.max(0,n-1):Math.min(4,n+2);
  if(!o&&ok)return;if(o&&nn===n)return;state.miss[key]={n:nn,t:Date.now()};
}
const missKeys=()=>Object.keys(state.miss).filter(k=>state.miss[k]&&state.miss[k].n>0).sort((a,b)=>state.miss[b].n-state.miss[a].n);

/* ───────────── runtime capabilities (all optional) ───────────── */
// window.claude is there before this script when the page runs inside Claude; elsewhere every feature stays off
const use=n=>new Promise(res=>{if(!('claude' in window))return res(null);let k=0;const go=()=>{if(window.claude&&typeof window.claude.use==='function')window.claude.use(n).then(res,()=>res(null));else if(++k>30)res(null);else setTimeout(go,100)};go()});
let remote=null,rTimer=null,rBusy=false,rAgain=false;
const SYNC_F=['kr','wd','snd','acc','done','miss','log','aud','saved','gap','anc','pick'];
function setSaveNote(){
  const el=$('#saveNote'),warning=$('#saveWarning');
  const message=unreadable?'Your saved progress could not be read. The original data is untouched.':
    writeFailed?'This browser could not save your latest progress.':'';
  if(warning){warning.hidden=!message;warning.querySelector('span').textContent=message}
  if(el)el.textContent=message||(remote?'Your progress syncs to your Claude account.':'Your progress is saved in this browser.');
}
// Account snapshots and updates from other browser tabs share the same
// timestamped rows, per-device totals and intentional replacement marker.
function mergeRemote(data){
  if(data?.app!=null&&data.app!=='kural-vazhi')return null;
  const r=migrate(data);
  if(!validProgress(r))return null;
  if(r.replacedAt<state.replacedAt)return false;
  if(r.replacedAt>state.replacedAt){
    if(!completeSnapshot(data))return null;
    if(typeof clearDrafts==='function')clearDrafts();
    if(state.legacy)r.legacy=state.legacy;
    state=r;return true;
  }
  let changed=false;
  for(const f of ROW_FIELDS){
    for(const [key,row] of Object.entries(r[f])){
      const local=state[f][key];
      if(!local||row.t>local.t||(f==='aud'&&row.t===local.t&&row.t2>(local.t2||0))){
        state[f][key]=row;changed=true;
      }
    }
  }
  for(const f of ['gap','anc','pick'])if(r[f].t>state[f].t){state[f]=r[f];changed=true}
  for(const [date,devices] of Object.entries(r.log)){
    const dst=state.log[date]||(state.log[date]={});
    for(const [dev,counts] of Object.entries(devices)){
      const local=dst[dev]||(dst[dev]={});
      for(const [key,value] of Object.entries(counts))if(value>(local[key]||0)){local[key]=value;changed=true}
    }
  }
  if(r.legacy&&!state.legacy){state.legacy=r.legacy;changed=true}
  return changed;
}
const bodyOf=()=>{const o={v:3,replacedAt:state.replacedAt};SYNC_F.forEach(f=>o[f]=state[f]);return o};
function acceptRemote(data){
  const changed=mergeRemote(data);
  if(changed===null){remote=null;setSaveNote();return false}
  if(changed){
    saveLocal();
    if(typeof onRemoteChange==='function')onRemoteChange();
  }
  return true;
}
async function initRemote(){
  const [db,user]=await Promise.all([use('db'),use('user')]);
  if(!db||!user)return;
  let id=null;try{id=await user.id()}catch(e){}
  if(!id)return;
  let ref;try{ref=db.doc('data/users/'+id+'/progress')}catch(e){return}
  try{
    const snap=await ref.get();
    remote=ref;setSaveNote();
    let before=null;
    if(snap.exists){const d=snap.data();before=JSON.stringify(d);if(!acceptRemote(d))return}
    const empty=SYNC_F.every(f=>{const v=state[f];return !v||(typeof v==='object'&&!Object.keys(v).length)||(v.t===0)});
    if(JSON.stringify(bodyOf())!==before&&!(before===null&&empty))queueRemote();
  }catch(e){}
}
function queueRemote(){if(!remote)return;clearTimeout(rTimer);rTimer=setTimeout(flushRemote,1200)}
async function flushRemote(){
  if(!remote)return;
  if(rBusy){rAgain=true;return}
  rBusy=true;
  try{
    const snap=await remote.get();
    if(!snap.exists||acceptRemote(snap.data()))await remote.set(bodyOf());
  }catch(e){if(e&&['invalid_argument','revoked','not_granted'].includes(e.code)){remote=null;setSaveNote()}}
  rBusy=false;
  if(rAgain){rAgain=false;flushRemote()}
}

// speech: Claude's voice where it reads Tamil, else a Tamil voice installed on the device
let tts=null,ttsTa=false,bVoice=null,speech=null,ttsVoices=['buttery'];
// Device voices can arrive after the first render. Switch guidance without
// replacing any forms or interrupting the learner's selection.
const voiceText=(on,off)=>`<span class="spk">${esc(on)}</span><span class="no-voice">${esc(off)}</span>`;
function updateSpeechControls(root=document){
  for(const b of $$('.tile[data-say]:not([data-pl]),.cir[data-say]',root))b.disabled=!speech;
}
function decideSpeech(){
  speech=(!prefs.aiFree&&tts&&ttsTa)?'tts':bVoice?'browser':null;
  document.body.classList.toggle('no-speech',!speech);updateSpeechControls();
}
async function initSpeech(){
  decideSpeech();
  try{
    if('speechSynthesis' in window){
      const pickV=()=>{const v=speechSynthesis.getVoices().find(v=>/^ta/i.test(v.lang));if(v&&!bVoice){bVoice=v;decideSpeech()}};
      pickV();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',pickV);
    }
  }catch(e){}
  tts=await use('tts');
  if(tts){
    const langs=tts.languages?await tts.languages().catch(()=>undefined):undefined;ttsTa=!langs||langs.some(l=>/^ta/i.test(l));
    try{const v=tts.voices?await tts.voices():null;if(v&&v.length)ttsVoices=v}catch(e){}
  }
  decideSpeech();
}
const cleanSay=t=>String(t).replace(/\|/g,'').replace(/(^|\s)-|-(?=\s|$)/g,'$1').trim();
function ttsFail(e){if(e&&(e.code==='not_granted'||e.code==='unavailable')){tts=null;decideSpeech()}}
// o.voice picks one of Claude's voices, so a sound can be heard in more than one (high-variability listening)
function say(text,slow,o){
  text=cleanSay(text);
  const sp=speech;
  if(!text||!sp)return;
  const rate=slow?0.7:0.88;
  if(sp==='tts')tts.speak(text,Object.assign({language:'ta',rate},o&&o.voice?{voice:o.voice}:{})).catch(ttsFail);
  else{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=bVoice;u.lang=bVoice.lang;u.rate=rate;speechSynthesis.speak(u)}catch(e){}}
}
// a run of lines read as one reading; onLine(i) as each starts, onEnd() at the end
let sayRun=0;
function sayLines(lines,onLine,onEnd){
  lines=lines.map(cleanSay).filter(Boolean);const sp=speech;
  if(!lines.length||!sp)return false;
  const run=++sayRun;
  if(sp==='tts'){
    let off=null;try{off=tts.onLine?tts.onLine(e=>{if(run===sayRun&&onLine)onLine(e.line)}):null}catch(e){}
    tts.speak(lines.map(t=>({text:t,language:'ta'})),{language:'ta',rate:0.85}).then(()=>{if(run===sayRun&&onEnd)onEnd()},e=>{ttsFail(e);if(run===sayRun&&onEnd)onEnd()}).finally(()=>{if(off)off()});
  }else{
    try{speechSynthesis.cancel();lines.forEach((t,i)=>{const u=new SpeechSynthesisUtterance(t);u.voice=bVoice;u.lang=bVoice.lang;u.rate=0.85;u.onstart=()=>{if(run===sayRun&&onLine)onLine(i)};if(i===lines.length-1)u.onend=()=>{if(run===sayRun&&onEnd)onEnd()};speechSynthesis.speak(u)})}catch(e){}
  }
  return true;
}
function stopSay(){sayRun++;try{if(speech==='tts'&&tts)tts.stop().catch(()=>{});else if(speech==='browser')speechSynthesis.cancel()}catch(e){}}

let sample=null,dict=null,dictTa=true;
use('sample').then(s=>{sample=s;document.body.classList.toggle('has-ask',!!s)});
use('dictation').then(d=>{dict=d;document.body.classList.toggle('has-dict',!!d)});
const aiOn=()=>!!sample&&!prefs.aiFree;

// quiet sounds, synthesised so nothing has to load; only ever played after a tap
let actx=null;
function tone(seq){
  if(!prefs.sfx)return;
  try{
    actx=actx||new (window.AudioContext||window.webkitAudioContext)();
    const t0=actx.currentTime+.01;
    for(const [f,st,du,type,vol] of seq){
      const o=actx.createOscillator(),g=actx.createGain();o.type=type||'sine';o.frequency.value=f;
      g.gain.setValueAtTime(0,t0+st);g.gain.linearRampToValueAtTime(vol||.08,t0+st+.015);g.gain.exponentialRampToValueAtTime(.0001,t0+st+du);
      o.connect(g);g.connect(actx.destination);o.start(t0+st);o.stop(t0+st+du+.03);
    }
  }catch(e){}
}
const SFX={
  ok:()=>tone([[660,0,.14,'sine',.07],[880,.1,.24,'sine',.06]]),
  bad:()=>tone([[330,0,.28,'sine',.06]]),
  bell:()=>tone([[528,0,2.2,'sine',.07],[1056,0,1.4,'sine',.025],[792,.02,1.8,'sine',.02]]),
  tap:()=>tone([[520,0,.05,'sine',.03]])
};
