/* Backup files, browser storage and account sync use the same progress records.
   Validate before handing any imported data to the planner or the renderer. */
const progressMap=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const inRange=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const verseNumber=n=>inRange(n,K_N)&&n>0;
const safeKey=k=>!Object.hasOwn(Object.prototype,k)&&k!=='prototype';
const validTime=t=>inRange(t,Date.now()+7*DAY);

function validLesson(p){
  if(!progressMap(p))return false;
  if(p.kind==='sound')return SOUND_LESSONS.some(x=>x.id===p.id);
  if(p.kind==='pattern')return PLESSONS.some(x=>x.id===p.id);
  if(!verseNumber(p.n)||(p.c!=null&&p.c!==Math.ceil(p.n/10)))return false;
  return p.kind==='kural'||(p.kind==='worked'&&!!BY_N[p.n]&&p.id==='k'+p.n);
}
function validProgressRow(field,key,x){
  if(!safeKey(key)||!progressMap(x)||!validTime(x.t??0))return false;
  if(['kr','wd','snd'].includes(field)){
    if(!inRange(x.b??0,8)||!inRange(x.d??0,8640000000000000))return false;
  }
  switch(field){
    case 'kr':return verseNumber(+key)&&String(+key)===key&&inRange(x.p,3)&&inRange(x.r??0,Number.MAX_SAFE_INTEGER);
    case 'saved':return verseNumber(+key)&&String(+key)===key&&typeof x.on==='boolean';
    case 'wd':return typeof x.ta==='string'&&!!x.ta&&(x.g==null||typeof x.g==='string')&&
      inRange(x.n??0,K_N)&&(x.pat?Object.hasOwn(PBY,x.pat)&&key==='p:'+x.pat:key==='w:'+x.ta);
    case 'snd':return PRON_REC.some(r=>r.sid===key);
    case 'done':return typeof x.on==='boolean'&&/^[skp]\d+$/.test(key);
    case 'acc':return inRange(x.n,Number.MAX_SAFE_INTEGER);
    case 'miss':{
      const [kind,id,i]=key.split(':');
      if(!inRange(x.n,4)||!id)return false;
      if(kind==='pt'||kind==='pf')return Object.hasOwn(PBY,id)&&inRange(+i,PBY[id].ex.length-1);
      return ['kq','kw','sd'].includes(kind);
    }
    case 'aud':return validTime(x.t)&&typeof x.pass==='boolean'&&inRange(x.recall,100)&&
      (x.cov==null||Number.isFinite(x.cov)&&x.cov>=0&&x.cov<=100);
    default:return false;
  }
}
const ROW_FIELDS=['kr','wd','snd','acc','done','miss','aud','saved'];
function validProgress(s){
  if(!s||!validTime(s.replacedAt)||!progressMap(s.log))return false;
  for(const f of ROW_FIELDS){
    if(!progressMap(s[f]))return false;
    for(const [key,x] of Object.entries(s[f]))if(!validProgressRow(f,key,x))return false;
  }
  for(const [date,devices] of Object.entries(s.log)){
    if(!/^\d{4}-\d\d-\d\d$/.test(date)||dayKey(new Date(date+'T12:00:00'))!==date||!progressMap(devices))return false;
    for(const [device,totals] of Object.entries(devices)){
      if(!safeKey(device)||!progressMap(totals))return false;
      if(!Object.entries(totals).every(([k,v])=>/^[filounw]$/.test(k)&&inRange(v,Number.MAX_SAFE_INTEGER)))return false;
    }
  }
  if(![s.pick,s.gap,s.anc].every(x=>progressMap(x)&&validTime(x.t)))return false;
  return inRange(s.anc.c,K_CH)&&(!s.pick.kind||validLesson(s.pick))&&
    Array.isArray(s.gap.items)&&s.gap.items.every(validLesson);
}
function completeSnapshot(raw){
  if(!progressMap(raw)||(raw.app!=null&&raw.app!=='kural-vazhi'))return false;
  // Earlier downloads are untagged v3 files. Never treat unrelated JSON,
  // or a partial account update, as a full replacement for a learner's work.
  if(raw.v===2)return ['kr','words','done','miss','xp','ach'].every(k=>progressMap(raw[k]));
  if(raw.v!==3)return false;
  const required=raw.app||raw.replacedAt!=null?SYNC_F:['kr','wd','done','miss','log','aud','gap','pick','anc'];
  return required.every(k=>progressMap(raw[k]));
}
function readBackup(text){
  const raw=JSON.parse(text);
  if(!completeSnapshot(raw))return null;
  const progress=migrate(raw);
  return validProgress(progress)?progress:null;
}
let lastLocal=null;
function writeProgress(data){
  try{
    const raw=JSON.stringify(data);
    localStorage.setItem(LS,raw);
    lastLocal=raw;
    return true;
  }catch{return false}
}
// The storage event can arrive after a click in a different tab. Check the
// current value before saving too. Only parse a snapshot we haven't seen.
function readOtherTab(){
  if(unreadable)return null;
  let raw;
  try{raw=localStorage.getItem(LS)}catch{return null}
  if(raw===lastLocal||raw==null)return false;
  let incoming;
  try{incoming=JSON.parse(raw)}catch{}
  const changed=completeSnapshot(incoming)?mergeRemote(incoming):null;
  if(changed===null){unreadable=true;setSaveNote();return null}
  lastLocal=raw;
  return changed;
}
function saveLocal(){
  if(unreadable)return;
  const updated=readOtherTab();
  if(unreadable)return;
  const failed=updated===null||!writeProgress(state);
  if(failed!==writeFailed){writeFailed=failed;setSaveNote()}
  if(updated&&typeof onRemoteChange==='function')queueMicrotask(onRemoteChange);
}
function loadProgress(){
  try{
    const raw=localStorage.getItem(LS);
    lastLocal=raw;
    if(raw==null){writeFailed=!writeProgress(state);return}
    const old=JSON.parse(raw),s=migrate(old);
    if(!validProgress(s)||(old.v===3?!completeSnapshot(old):!old.done&&!old.cards&&!old.kr&&!old.words)){
      unreadable=true;return;
    }
    state=s;
    if(old.v!==3){
      migrated=true;
      localStorage.setItem('kural-vazhi:v2-backup',raw);
      saveLocal();
    }
  }catch{unreadable=true}
}
// A restore or reset is intentional replacement, not an ordinary merge.
// Save atomically before changing the live session. Newer replacements win
// on sync, including when the other device still has individual older rows.
function replaceProgress(data){
  const replacement={...data,replacedAt:Math.max(Date.now(),state.replacedAt+1)};
  if(!writeProgress(replacement))return false;
  state=replacement;unreadable=writeFailed=false;
  if(typeof clearDrafts==='function')clearDrafts();
  setSaveNote();queueRemote();
  return true;
}
function backupJSON(){
  return JSON.stringify({app:'kural-vazhi',exportedAt:Date.now(),...state});
}
function downloadBackup(){
  const blob=new Blob([backupJSON()],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='kural-vazhi-'+dayKey()+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
