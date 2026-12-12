/* ───────────── a sitting: the method's session, scaled to the time you have ─────────────
   settle the body and breath → gather in (one target, distractions away) → a timed focus block on one idea
   → a closed-book teach-back → stop cleanly and rest with no input. */
const contBtn=(lab,dis)=>`<button type="button" class="btn primary big" data-pl="continue"${dis?' disabled':''}>${lab||'Continue'}</button>`;
const kShow=(K,small)=>`<div class="k-show${small?' small':''}"><p class="k-show-ta" lang="ta">${kLinesHTML(K)}</p>${prefs.tr==='off'?'':`<p class="tr k-show-tr">${kGuideHTML(K)}</p>`}</div>`;
const pearlKey=it=>it.kind==='kural'||it.kind==='worked'?'k'+it.n:it.id;
function addStudied(it){if(!SES||!it)return;const k=pearlKey(it);if(!SES.studied.some(x=>pearlKey(x)===k))SES.studied.push(it)}

/* ---------- pattern questions ---------- */
const taIn=s=>`<span class="ta-in" lang="ta">${esc(s)}</span>`;
function exPatMeaning(P,i,review){
  const [w,n,g]=P.ex[i%P.ex.length],o=optsFrom(P.gist,shuffle(PATTERNS.filter(x=>x.id!==P.id)).map(x=>x.gist),x=>x);
  return{t:'pick',prompt:`In ${taIn(w)} (Kural ${n}), what does the pattern add?`,opts:o.map(x=>({label:x})),ans:o.indexOf(P.gist),
    explain:`${ta(P.form)}: ${esc(P.name)}. ${ta(w)} means “${esc(g)}”.`,key:`pt:${P.id}:${i%P.ex.length}`,wid:review?'p:'+P.id:null,strand:'l'};
}
function exPatFind(P,i){
  const [w,n,g]=P.ex[i%P.ex.length],K=kuralAt(n),fs=[...new Set(K.cirs.map(foot))];
  if(!fs.includes(w))return null;
  const same=new Set([...P.forms,...P.ex.map(x=>x[0])]);
  const o=optsFrom(w,shuffle(fs.filter(x=>!same.has(x))),x=>x);if(o.length<3)return null;
  return{t:'pick',prompt:`Which foot of Kural ${n} carries ${esc(P.gist.split(':')[0])}?`,kural:kLinesHTML(K),opts:o.map(kOpt),ans:o.indexOf(w),
    explain:`${ta(w)}: ${esc(g)} (${esc(P.name.toLowerCase())}).`,key:`pf:${P.id}:${i%P.ex.length}`,strand:'l'};
}
function exFromKey(k){
  const p=k.split(':');
  if(p[0]==='kq')return exFromKq(p[1],+p[2]);
  if(p[0]==='sd')return exFromSd(k);
  if(p[0]==='pt'&&PBY[p[1]])return exPatMeaning(PBY[p[1]],+p[2]);
  if(p[0]==='pf'&&PBY[p[1]])return exPatFind(PBY[p[1]],+p[2]);
  if(p[0]==='kw'){const c=CARD_WORDS.find(x=>x.id===p.slice(1).join(':'));return c?exFromQ(Object.assign(qMeaning(inLesson(c,c.L),c.L),{key:k})):null}
  return null;
}

/* ---------- what each part of a plan becomes ---------- */
function pearlQueue(P){
  if(P.kind==='sound'){const q=[{t:'sstudy',id:P.id,pearl:P,strand:'l'}];if(P.id==='s5')q.push({t:'listen',K:kuralAt(1),pearl:P,strand:'i'});return [...q,...soundExercises(P.id),{t:'mark',m:'pearl',p:P}]}
  if(P.kind==='pattern'){
    const PL=PLESSONS.find(x=>x.id===P.id),q=[],mix=[];
    PL.ids.forEach((id,j)=>{const T=PBY[id];q.push({t:'pstudy',pid:id,pearl:j?null:P,strand:'l'});q.push(exPatMeaning(T,0))});
    PL.ids.forEach(id=>{const T=PBY[id],f=exPatFind(T,0)||exPatFind(T,1);if(f)mix.push(f);if(T.ex.length>1)mix.push(exPatMeaning(T,1))});
    return [...q,...shuffle(mix),{t:'mark',m:'pearl',p:P}];
  }
  const K=kuralAt(P.n);
  if(P.kind==='worked'&&BY_N[P.n]){const L=BY_N[P.n];
    return [{t:'listen',K,pearl:P,strand:'i'},{t:'study',L,fade:fadeOf(P.n),strand:'l'},...kuralExercises(L),exKType(K),{t:'collect',K,L,strand:'l'},{t:'mark',m:'pearl',p:P}]}
  return [{t:'listen',K,pearl:P,strand:'i'},{t:'attempt',K,strand:'i'},{t:'collect',K,strand:'l'},exKWhich(K),exKMeaning(K),exKChapter(K),exKComplete(K),exKOrder(K,false),exKOrder(K,true),{t:'mark',m:'pearl',p:P}];
}
function gapQueue(g){
  if(g.kind==='kural'||g.kind==='worked'){const K=kuralAt(g.n);return [{t:'listen',K,brief:1,gap:g,strand:'i'},exKComplete(K),exKType(K)]}
  if(g.kind==='sound')return [{t:'sstudy',id:g.id,gap:g,strand:'l'},...soundExercises(g.id).slice(0,3)];
  if(g.kind==='pattern'){const PL=PLESSONS.find(x=>x.id===g.id);return [...PL.ids.map((id,j)=>({t:'pstudy',pid:id,gap:j?null:g,strand:'l'})),...PL.ids.map(id=>exPatMeaning(PBY[id],1))]}
  return [];
}
function reviewQueue(it){
  const q=[];
  it.ks.forEach((n,i)=>{const K=kuralAt(n),ex=i%3===0?exKType(K):i%3===1?exKComplete(K):exKOrder(K,true);q.push({...ex,review:true})});
  it.ws.forEach(id=>{const o=state.wd[id];if(!o)return;if(o.pat&&PBY[o.pat])q.push(exPatMeaning(PBY[o.pat],Math.floor(Math.random()*9),true));else q.push({t:'flash',id,wid:id,noRetry:true,strand:'l'})});
  missKeys().filter(k=>!/^kq:/.test(k)||!it.ks.includes(+k.split(':')[2])).slice(0,3).forEach(k=>{const e=exFromKey(k);if(e)q.push({...e,noSeen:true})});
  return shuffle(q);
}
function itemQueue(it){
  if(it.kind==='gap')return gapQueue(it.g);
  if(it.kind==='pearl')return pearlQueue(it.p);
  if(it.kind==='output')return [{t:'explain',n:it.n,strand:'o'}];
  if(it.kind==='review')return reviewQueue(it);
  if(it.kind==='fluency')return [{t:'fintro',strand:'u'},...it.ks.map(n=>({t:'recite',K:kuralAt(n),noRetry:true,strand:'u'}))];
  if(it.kind==='input')return [{t:'read',c:it.c,strand:'i'}];
  return [];
}
function itemLabel(it){
  if(it.kind==='gap'){const g=it.g;return g.kind==='kural'||g.kind==='worked'?`Look again at Kural ${g.n}`:`Look again: ${pearlInfo(g).title}`}
  if(it.kind==='pearl'){const I=pearlInfo(it.p);return `${I.title}${I.sub?' · '+I.sub:''}`}
  if(it.kind==='output')return `Explain Kural ${it.n} in your own words`;
  if(it.kind==='review'){const a=it.ks.length,b=it.ws.length;return `Review ${[a?`${a} kural${a>1?'s':''}`:'',b?`${b} word${b>1?'s':''}`:''].filter(Boolean).join(' and ')} due`}
  if(it.kind==='fluency')return `Fluency: recite ${it.ks.length} known kurals`;
  if(it.kind==='input')return `Read chapter ${it.c} straight through`;
  return '';
}
const ITEM_TAG={gap:'Gap',pearl:'Pearl',output:'Output',review:'Review',fluency:'Fluency',input:'Input'};
function planListHTML(plan){
  return `<ol class="plan">${plan.items.map(it=>`<li class="pl-it s-${it.strand}${it.fits?'':' later'}"><span class="pl-tag">${ITEM_TAG[it.kind]}</span><span class="pl-lab">${it.kind==='pearl'?`<b>${esc(itemLabel(it))}</b>`:esc(itemLabel(it))}</span><span class="pl-min tnum">${it.fits?`~${it.est} min`:'if time allows'}</span></li>`).join('')||'<li class="pl-it">Nothing new is due. Choose an anchor chapter in the Kural tab, or rest.</li>'}</ol>`;
}

/* ---------- starting runs ---------- */
function startSitting(lenKey,preview){
  closeSheet&&closeSheet();
  const plan=preview||planSitting(lenKey||prefs.len),q=[{t:'breath',min:plan.lens.breath},{t:'gather'}];
  if(plan.pearl!==state.pick&&plan.pearl?.kind==='kural'&&plan.pearl.c&&plan.pearl.c!==ancCh())setAnchor(plan.pearl.c);
  plan.items.forEach(it=>q.push(...itemQueue(it)));
  q.push({t:'mark',m:'teach'},{t:'rest',min:plan.lens.rest},{t:'summary'});
  startRun({kind:'sitting',plan,target:plan.target,queue:q,revK:plan.items.filter(i=>i.kind==='review').flatMap(i=>i.ks)});
}
function startQuick(P){
  if(auditHold()&&(P.kind==='kural'||P.kind==='worked'||P.kind==='sound'||P.kind==='pattern')){toast('New material is paused by the last audit. Reviewing what is due instead.');return startReview()}
  startRun({kind:'study',queue:[...pearlQueue(P),...(P.kind==='kural'||P.kind==='worked'?[{t:'explain',n:P.n,strand:'o'}]:[]),{t:'rest',min:12},{t:'summary'}]});
}
function startReview(){
  const ks=kDue().slice(0,8),ws=wdDue().slice(0,12);
  if(!ks.length&&!ws.length&&!missKeys().length){toast('Nothing is due. Your next reviews are on their way.');return}
  startRun({kind:'study',queue:[...reviewQueue({ks,ws}),{t:'summary'}]});
}
function startRead(c){startRun({kind:'study',queue:[{t:'read',c,strand:'i'},{t:'summary'}]})}
function startChapterStudy(c){
  if(auditHold()){toast('New material is paused by the last audit. Reviewing what is due instead.');return startReview()}
  const ks=[...chKurals(c)].sort((a,b)=>(kp(a)>=3)-(kp(b)>=3)).slice(0,3),q=[{t:'read',c,strand:'i'}];
  ks.forEach(n=>q.push(...pearlQueue({kind:'kural',n})));
  q.push({t:'rest',min:12},{t:'summary'});
  startRun({kind:'study',queue:q});
}
function startPronLab(){
  const due=soundDue();
  startRun({kind:'lab',queue:[...pronQueue(),{t:'summary'}]});
  if(due.length)toast('Sounds due for review are in this lab run.');
}
function studyKural(n){if(auditHold()){toast('New material is paused by the last audit. Reviewing what is due instead.');return startReview()}
  const P=BY_N[n]&&!nodeDone('k'+n)?{kind:'worked',n,id:'k'+n}:{kind:'kural',n};startQuick(P)}

/* ---------- the top bar during a sitting ---------- */
let tickT=null,brT=null,restT=null;
function stopTimers(){clearInterval(tickT);clearInterval(brT);clearInterval(restT);tickT=brT=restT=null}
const inFocus=()=>SES&&SES.kind==='sitting'&&SES.focusStart&&!SES.teachStarted;
function sitTop(){
  if(!SES||SES.kind!=='sitting')return null;
  const e=SES.queue[SES.i],ph=e.t==='breath'?'Settle':e.t==='gather'?'Gather in':inFocus()?'Focus':e.t==='teach'?'Teach back':e.t==='rest'?'Rest':'Done';
  const left=inFocus()?Math.max(0,Math.round((SES.focusEnd-Date.now())/1000)):0;
  return `<div class="pl-top"><div class="pl-top-in"><button type="button" class="pl-x" data-pl="quit" aria-label="End the sitting">${ICON.x}</button>
    <span class="sit-ph">${esc(ph)}</span>
    ${inFocus()?`<span class="sit-timer tnum${SES.timeUp?' up':''}" id="plTimer" role="timer" aria-label="Time left in the focus block">${SES.timeUp?'Time':fmtTime(left)}</span><span class="sit-msg" id="sitMsg" aria-live="polite"></span>
      <button type="button" class="pl-wander" data-pl="wander" title="My mind wandered, and I am back">${ICON.back}<span>Back</span>${SES.w?`<b class="tnum">${SES.w}</b>`:''}</button>`:'<span class="grow"></span>'}</div></div>`;
}
function tick(){
  if(!inFocus())return;
  const left=Math.round((SES.focusEnd-Date.now())/1000),el=$('#plTimer');
  if(left<=0&&!SES.timeUp){SES.timeUp=true;SFX.bell();const m=$('#sitMsg');if(m)m.textContent='Time. Finish this one; the teach-back is next.'}
  if(el){el.textContent=SES.timeUp?'Time':fmtTime(Math.max(0,left));el.classList.toggle('up',!!SES.timeUp)}
}
function wander(){
  if(!SES)return;SES.w++;
  const m=$('#sitMsg');if(m){m.textContent=`Noticed. Back to: ${SES.target}`;clearTimeout(m._t);m._t=setTimeout(()=>{m.textContent=''},3500)}
  const b=$('#player .pl-wander');if(b){let x=b.querySelector('b');if(!x){x=document.createElement('b');x.className='tnum';b.appendChild(x)}x.textContent=SES.w}
}
// after each screen: stop the focus block when time is up; every 15 minutes, a moment of reflection
function sitHook(){
  if(!inFocus())return false;
  // The final answer may land on the time boundary. Apply its completion
  // before skipping optional items or inserting a reflection break.
  while(SES.queue[SES.i]?.t==='mark'&&SES.queue[SES.i].m==='pearl')runMark(SES.queue[SES.i++]);
  if(!SES.timeUp&&Date.now()>=SES.focusEnd)tick();
  const tIdx=SES.queue.findIndex((x,j)=>j>=SES.i&&x.t==='mark'&&x.m==='teach');
  if(tIdx<0)return false;
  if(SES.timeUp&&SES.i<tIdx){SES.total-=SES.queue.slice(SES.i,tIdx).filter(x=>x.t!=='mark').length;SES.i=tIdx;showEx();return true}
  if(SES.plan.lens.focus>=30&&Date.now()-SES.lastReflect>=15*60e3&&SES.i<tIdx){SES.lastReflect=Date.now();SES.queue.splice(SES.i,0,{t:'reflect'});SES.total++;showEx();return true}
  return false;
}

/* ---------- marks: moments in the queue that record progress ---------- */
function runMark(e){
  if(e.m==='pearl'){
    const P=e.p;
    SES.pendingPearl=null;
    const failedWorked=P.kind==='worked'&&SES.kmap&&SES.kmap[P.n]&&!Object.values(SES.kmap[P.n]).every(Boolean);
    const failedRun=SES.bad-SES.redeemed>(SES.priorMisses||0);
    if(failedWorked||failedRun){SES.pearlFailed=P;persist();return}
    if(state.pick.kind&&pearlKey(state.pick)===pearlKey(P))state.pick={t:Date.now()};
    if(P.kind==='sound'||P.kind==='pattern'||P.kind==='worked')markNode(P.id||('k'+P.n),true,{skip:0});
    if(P.kind==='pattern'){const PL=PLESSONS.find(x=>x.id===P.id);PL.ids.forEach(id=>{const T=PBY[id];if(!state.wd['p:'+id]||state.wd['p:'+id].x)state.wd['p:'+id]={ta:T.form,g:T.gist,pat:id,b:0,d:Date.now()+DAY,t:Date.now()}})}
    if(P.kind==='sound'&&P.id==='s5')kHeard(1);
    SES.pearlDone=P;persist();
  }
  if(e.m==='teach'){
    SES.teachStarted=true;clearInterval(tickT);
    let items=SES.studied.slice(-3);
    if(!items.length){const pool=SES.revK.length?SES.revK:kKnown();if(pool.length)items=[{kind:'kural',n:pick(pool)}]}
    const scr=items.map(it=>({t:'teach',it,strand:'o'}));
    SES.queue.splice(SES.i+1,0,...scr);SES.total+=scr.length;
  }
}

/* ---------- applying a run's results, once ---------- */
function applyRun(){
  if(!SES||SES.applied||SES.kind==='audit')return;SES.applied=true;accrueStop();
  const R=SES,now=Date.now();
  for(const k in R.kseen){
    // Leaving after one correct answer does not finish the rest of a lesson.
    if(R.kseen[k]&&R.pendingPearl&&R.pendingPearl.n===+k)continue;
    kReview(+k,R.kseen[k]);
  }
  if(R.smap)for(const sid in R.smap){const v=R.smap[sid];soundReview(sid,v.filter(Boolean).length>=Math.ceil(v.length/2))}
  if(state.pick.kind&&!state.pick.repeat&&pearlDone(state.pick))state.pick={t:now};
  if(R.kind==='sitting'&&R.teachRes&&R.teachRes.length){const key=it=>it.kind==='kural'||it.kind==='worked'?'k'+it.n:it.id;
    const retested=new Set(R.teachRes.map(x=>key(x.it))),kept=gaps().filter(g=>!retested.has(key(g)));
    setGaps([...kept,...R.teachRes.filter(x=>x.gap).map(x=>x.it)])}
  R.focusSecs=Math.min(R.focusSecs||0,R.kind==='sitting'?R.plan.lens.focus*60:3*3600);
  const n=R.kind==='sitting'&&R.focusStart?1:0;
  if(n||R.focusSecs)logAdd({f:R.focusSecs,...R.str,n,w:R.w});
  persist();
}

/* ---------- dictation: say it instead of typing (Tamil, where Claude offers it) ---------- */
let dictFor=null,dictOff=null;
const dictBtn=id=>dict&&dictTa&&!prefs.aiFree&&!(SES&&SES.kind==='audit')?`<button type="button" class="btn small dict-b" data-pl="dict" data-for="${id}">${ICON.mic}<span>${dictFor===id?'Stop':'Say it'}</span></button><span class="dict-p muted small" id="dictP-${id}"></span><span class="muted small">Dictation sends audio to Claude.</span>`:'';
function renderDictBtns(){$$('#player .dict-b').forEach(b=>{b.querySelector('span').textContent=dictFor===b.dataset.for?'Stop':'Say it';b.classList.toggle('on',dictFor===b.dataset.for)})}
function startDict(id){
  if(!dict)return;
  if(dictFor===id){dict.stop().catch(()=>{});return}
  if(dictFor)dict.stop().catch(()=>{});
  if(!dictOff)dictOff=[
    dict.onFinal(({text})=>{const x=dictFor&&document.getElementById(dictFor);if(!x)return;x.value=x.value?x.value+(/\s$/.test(x.value)||/^\s/.test(text)?'':' ')+text:text.replace(/^\s+/,'');x.dispatchEvent(new Event('input',{bubbles:true}));const p=$('#dictP-'+dictFor);if(p)p.textContent=''}),
    dict.onPartial(({text})=>{const p=dictFor&&$('#dictP-'+dictFor);if(p)p.textContent=text}),
    dict.onState(({state:st,reason})=>{if(st==='idle'){if(reason==='unavailable'){dictTa=false;$$('#player .dict-b').forEach(b=>b.remove());toast('Tamil dictation is not available here, so type instead.')}dictFor=null;renderDictBtns()}})
  ];
  dictFor=id;renderDictBtns();
  dict.start({language:'ta'}).catch(e=>{dictFor=null;if(e&&e.code==='unavailable'){dictTa=false;$$('#player .dict-b').forEach(b=>b.remove());toast('Tamil dictation is not available here, so type instead.')}renderDictBtns()});
}

/* ---------- the screens ---------- */
const BREATHS={'46':{label:'In 4 · out 6',d:'Breathe in for four counts and out for six: about six slow breaths a minute.',seq:[['Breathe in',4,1],['Breathe out',6,0]]},
  '484':{label:'4 · 8 · 4',d:'Vivekananda\'s beginner count: in for four, hold for eight, out for four.',seq:[['Breathe in',4,1],['Hold',8,1],['Breathe out',4,0]]}};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function startBreath(e){
  const P=BREATHS[prefs.breath]||BREATHS['46'],cyc=P.seq.reduce((a,x)=>a+x[1],0),total=e.min*60,t0=Date.now();
  e.on=true;renderPlayer();SFX.bell();
  let lastPh=-1;
  const step=()=>{
    if(!SES||SES.queue[SES.i]!==e){clearInterval(brT);return}
    const el=(Date.now()-t0)/1000;
    if(SES.confirm)return;
    if(el>=total){clearInterval(brT);e.done=true;SFX.bell();advance();return}
    const inC=el%cyc;let acc=0,ph=0;while(ph<P.seq.length-1&&inC>=acc+P.seq[ph][1]){acc+=P.seq[ph][1];ph++}
    const [lab,len,big]=P.seq[ph],left=Math.ceil(acc+len-inC),dot=$('#brDot');
    if(ph!==lastPh&&dot){lastPh=ph;dot.style.transition=reduced()?'none':`transform ${len}s ease-in-out`;dot.style.transform=`scale(${big?1:.55})`}
    const L=$('#brLab'),N=$('#brN'),C=$('#brCyc'),R=$('#brLeft');
    if(L)L.textContent=lab;if(N)N.textContent=left;if(C)C.textContent=Math.floor(el/cyc);if(R)R.textContent=fmtTime(Math.max(0,Math.round(total-el)));
  };
  clearInterval(brT);brT=setInterval(step,200);setTimeout(step,30);
}
function noteSound(e,ok){if(!e.sid)return;SES.smap=SES.smap||{};(SES.smap[e.sid]=SES.smap[e.sid]||[]).push(!!ok)}
SCREENS.beats={graded:true,
  body:e=>`<p class="ex-tag">Pronunciation · Timing</p><h2 class="ex-h">How many beats does the marked part last?</h2>
    <div class="ex-big"><span class="ex-big-ta" lang="ta">${e.mark&&e.target.includes(e.mark)?esc(e.target).replace(esc(e.mark),`<mark>${esc(e.mark)}</mark>`):esc(e.target)}</span>
      <div class="ex-big-sub"><span>${esc(e.gloss)}</span></div></div>
    <div class="ls-acts"><button type="button" class="btn spk" data-say="${esc(e.target)}">${SPK} Hear it</button>
      <button type="button" class="btn" data-pl="tap">Tap the beats <span class="tnum">${'●'.repeat(e.taps||0)}</span></button>
      <button type="button" class="btn ghost" data-pl="treset">Reset taps</button></div>
    <p class="muted">Only the marked part is counted: a long vowel lasts two beats; a double consonant holds its closure for one extra beat. Tap as you say it slowly.</p>
    ${e.checked?`<p class="fb ${e.taps===e.beats?'good':'bad'}" aria-live="polite">${e.taps===e.beats?`Right: ${e.beats} beat${e.beats>1?'s':''}.`:`That was ${e.beats} beat${e.beats>1?'s':''} — say it again slowly and hold the long part.`}</p>`:''}`,
  foot:e=>footWrap('','',e.checked?contBtn():`<button type="button" class="btn primary big" data-pl="bcheck">Check</button>`),
  click:(a,b,e)=>{if(a==='tap'){e.taps=(e.taps||0)+1;SFX.tap();renderPlayer();return true}
    if(a==='treset'){e.taps=0;renderPlayer();return true}
    if(a==='bcheck'){e.checked=true;const ok=e.taps===e.beats;ok?SFX.ok():SFX.bad();record(e,ok);renderPlayer();return true}}
};
let recState=null;
function releaseMic(take){
  clearTimeout(take.timeout);
  take.stream?.getTracks().forEach(track=>track.stop());
}
function stopRecording(discard=false){
  const take=recState;if(!take)return;
  // Invalidate an outstanding permission request too. getUserMedia itself
  // cannot be cancelled, so the continuation will release any late stream.
  if(discard||!take.rec)recState=null;
  try{if(take.rec?.state==='recording')take.rec.stop()}
  finally{releaseMic(take)}
}
async function measureTake(blob){
  let ctx;
  try{
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    const buf=await ctx.decodeAudioData(await blob.arrayBuffer());
    const ch=buf.getChannelData(0),bins=48,wave=[];
    for(let i=0;i<bins;i++){
      let m=0;const s=Math.floor(i*ch.length/bins),en=Math.floor((i+1)*ch.length/bins);
      for(let j=s;j<en;j+=Math.max(1,Math.floor((en-s)/50)))m=Math.max(m,Math.abs(ch[j]));
      wave.push(Math.round(m*100)/100);
    }
    return {wave,dur:Math.round(buf.duration*100)/100};
  }catch{return {wave:null,dur:null}}
  finally{if(ctx)ctx.close().catch(()=>{})}
}
async function toggleRecord(e){
  if(recState){stopRecording();renderPlayer();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('Recording is unavailable. Say it aloud, then rate yourself.');return}
  const take=recState={screen:e};
  const active=()=>recState===take&&SES?.queue[SES.i]===e;
  renderPlayer();
  try{
    const stream=take.stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(!active()){releaseMic(take);return}
    if(document.hidden||SES.confirm){stopRecording(true);renderPlayer();return}
    const rec=take.rec=new MediaRecorder(stream),chunks=[];
    rec.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)};
    rec.onerror=()=>{
      releaseMic(take);
      if(active()){recState=null;toast('Recording stopped. Please try again.');renderPlayer()}
    };
    rec.onstop=async()=>{
      releaseMic(take);
      if(!active())return;
      if(!chunks.length){recState=null;toast('No audio captured. Try again.');renderPlayer();return}
      const blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});
      const analysis=await measureTake(blob);
      if(!active())return;
      recState=null;
      if(e.own)URL.revokeObjectURL(e.own);
      Object.assign(e,analysis,{own:URL.createObjectURL(blob)});
      renderPlayer();
    };
    rec.start();
    take.timeout=setTimeout(()=>{if(active())stopRecording()},30000);
    renderPlayer();
  }catch{
    releaseMic(take);
    if(active()){recState=null;toast('Microphone unavailable. Say it aloud, then rate yourself.');renderPlayer()}
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&recState){stopRecording();renderPlayer()}
});
const waveSVG=e=>e.wave?`<svg viewBox="0 0 96 24" style="width:100%;height:36px" role="img" aria-label="Your voice waveform, ${e.dur||'?'} seconds"><polyline fill="none" stroke="currentColor" stroke-width="1" points="${e.wave.map((v,i)=>`${i*2},${22-v*20}`).join(' ')}"/></svg><p class="small muted">Your take: ${e.dur||'?'}s. A held long vowel or a double consonant's silence should be visible as length or a flat gap.</p>`:'';
SCREENS.record={graded:true,
  body:e=>{const hide=prefs.noGuide&&!e.revealed;return `<p class="ex-tag">Pronunciation · ${esc(e.sname||'Say it')}</p><h2 class="ex-h">${voiceText('Say it like the model','Say the word aloud')}</h2>
    <p class="note">${esc(e.cue||'')}</p>
    <div class="ex-big"><span class="ex-big-ta" lang="ta">${esc(e.target)}</span>
      <div class="ex-big-sub"><span>${hide?'Guide hidden until after you try':esc(e.gloss||'')}</span></div></div>
    ${hide?`<div class="center"><button type="button" class="btn small" data-pl="reveal">Reveal guide</button></div>`:''}
    <div class="ls-acts"><button type="button" class="btn spk" data-say="${esc(e.target)}">${SPK} Model</button>
      <button type="button" class="btn spk" data-say="${esc(e.target)}" data-slow="1">Slowly</button>
      <button type="button" class="btn ${recState?'primary':''}" data-pl="rec"${recState?.rec?.state==='inactive'?' disabled':''}>${!recState?'Record yourself':!recState.rec?'Cancel microphone request':recState.rec.state==='inactive'?'Preparing audio…':'Stop recording'}</button></div>
    <p class="muted small">Record up to 30 seconds. Your take stays on this device and clears when you leave this word.</p>
    ${e.own?`<audio controls src="${e.own}" aria-label="Your recording" style="width:100%"></audio>${waveSVG(e)}`:''}
    ${dict&&dictTa&&!prefs.aiFree?`<label class="fld"><span>Or let dictation check you (sends audio to Claude)</span><input id="recIn" type="text" autocomplete="off" placeholder="What dictation hears" value="${esc(e.dictText||'')}"></label><div class="ls-acts">${dictBtn('recIn')}<button type="button" class="btn small" data-pl="dcomp">Compare with the target</button></div>
      ${e.dfb?`<p class="fb ${e.dok?'good':'bad'}" aria-live="polite">${e.dfb}</p>`:''}`:''}
    <p class="muted small">${voiceText('Listen to the model and compare it with your recording.','There’s no Tamil voice here. Use the note above and listen back to your own recording.')} Your rating helps schedule the next review.</p>`},
  foot:e=>footWrap('','',e.rated?`<span class="small">What went wrong?</span><div class="seg" role="group" aria-label="What went wrong?">${[['length','Length'],['retroflex','Retroflex'],['dental','Teeth/lips'],['puff','Puff of air']].map(([k,l])=>`<button type="button" data-pl="atag" data-k="${k}">${l}</button>`).join('')}<button type="button" data-pl="atag" data-k="">Skip</button></div>`
    :`<div class="seg" role="group" aria-label="How did it sound?">${['Not yet','Close','Said it'].map((l,i)=>`<button type="button" data-pl="rate" data-v="${i}">${l}</button>`).join('')}</div>`),
  click:(a,b,e)=>{
    if(a==='rec'){toggleRecord(e);return true}
    if(a==='reveal'){e.revealed=true;renderPlayer();return true}
    if(a==='dcomp'){const heard=($('#recIn')||{}).value||'';e.dok=taKey(heard)===taKey(e.target);
      e.dfb=e.dok?`Dictation heard ${esc(heard)} — that matches.`:`Dictation heard ${esc(heard||'nothing')}; the target is ${esc(e.target)}.`;noteSound(e,e.dok);renderPlayer();return true}
    if(a==='rate'){const v=+b.dataset.v;noteSound(e,v===2);record(e,v===2);if(v===2){advance()}else{e.rated=true;renderPlayer()}return true}
    if(a==='atag'){if(b.dataset.k)accAdd(b.dataset.k);advance();return true}
  },
  input:(ev,e)=>{if(ev.target.id==='recIn')e.dictText=ev.target.value},
  onLeave:e=>{
    stopRecording(true);
    if(e.own){URL.revokeObjectURL(e.own);delete e.own}
  }
};
SCREENS.shadow={graded:true,
  body:e=>`<p class="ex-tag">Pronunciation · ${voiceText('Shadowing','Repetition')}</p><h2 class="ex-h">${voiceText('Speak with the voice','Say it aloud')}</h2>
    <div class="ex-big"><span class="ex-big-ta" lang="ta">${esc(e.target)}</span><div class="ex-big-sub"><span>${esc(e.gloss||'')}</span></div></div>
    <p class="muted">${voiceText('Play it slowly and speak along, a beat behind. Three passes, then once on your own.','Read it slowly three times, then look away and try it from memory.')}</p>
    <div class="ls-acts"><button type="button" class="btn spk" data-say="${esc(e.target)}" data-slow="1">Slowly, and shadow</button></div>
    <div class="sh-dots" role="group" aria-label="Shadowing passes">${[0,1,2].map(i=>`<button type="button" class="sh-d${i<(e.sh||0)?' on':''}" data-pl="shadowp" aria-label="Pass ${i+1}"></button>`).join('')}</div>`,
  foot:e=>footWrap('','',`<div class="seg" role="group" aria-label="Solo attempt">${['Not yet','Close','Said it'].map((l,i)=>`<button type="button" data-pl="rate" data-v="${i}">${l}</button>`).join('')}</div>`),
  click:(a,b,e)=>{
    if(a==='shadowp'){e.sh=Math.min(3,(e.sh||0)+1);SFX.tap();renderPlayer();return true}
    if(a==='rate'){const v=+b.dataset.v;noteSound(e,v===2);record(e,v===2);advance();return true}
  }
};
SCREENS.breath={
  body:e=>{const P=BREATHS[prefs.breath]||BREATHS['46'];return `<p class="ex-tag">${ta('ஆசனம் · பிராணாயாமம்')} · Settle</p>
    <h2 class="ex-h">Sit easily upright, and breathe slowly</h2>
    <p class="muted">Chest, neck and head in a line, shoulders loose, the body's weight on the ribs. ${esc(P.d)} Never strain; if you feel light-headed, breathe normally.</p>
    <div class="br-wrap"><div class="br-c"><div class="br-dot" id="brDot"></div><div class="br-in"><span class="br-lab" id="brLab">${e.on?'':'Ready'}</span><span class="br-n tnum" id="brN"></span></div></div></div>
    <p class="br-meta muted small center"><span id="brCyc">0</span> breaths · <span id="brLeft" class="tnum">${e.min}:00</span> left</p>
    ${e.on?'':`<div class="center"><div class="seg br-pat" role="group" aria-label="Breathing pattern">${Object.keys(BREATHS).map(k=>`<button type="button" data-pl="bpat" data-k="${k}" aria-pressed="${prefs.breath===k}">${esc(BREATHS[k].label)}</button>`).join('')}</div></div>`}`},
  foot:e=>footWrap('','',`<button type="button" class="btn ghost" data-pl="continue">${e.on?'Stop and go on':'Skip'}</button>${e.on?'':`<button type="button" class="btn primary big" data-pl="bstart">Begin · ${e.min} min</button>`}`),
  click:(a,b,e)=>{if(a==='bstart'){startBreath(e);return true}if(a==='bpat'){prefs.breath=b.dataset.k;savePrefs();renderPlayer();return true}},
  onLeave:()=>{clearInterval(brT)}
};
SCREENS.gather={
  body:()=>`<p class="ex-tag">${ta('பிரத்தியாகாரம்')} · Gather in</p><h2 class="ex-h">Shut out everything else</h2>
    <ul class="checks">${['My phone is in another room, or face down and silent','Other tabs, feeds and messages are closed','I have water, and nothing else to fetch'].map((t,i)=>`<li><label><input type="checkbox"> ${esc(t)}</label></li>`).join('')}</ul>
    <label class="fld"><span>One target for this sitting</span><input id="gTarget" type="text" value="${esc(SES.target)}" autocomplete="off"></label>
    <p class="muted small">When your mind wanders during the focus block, tap <b>Back</b> at the top and return to the target. Noticing is the training: there is no penalty.</p>
    <h3 class="s-h">The focus block</h3>${planListHTML(SES.plan)}`,
  foot:()=>footWrap('','',contBtn(`Begin focusing · ${SES.plan.lens.focus} min`)),
  input:ev=>{if(ev.target.id==='gTarget')SES.target=ev.target.value.trim()||SES.plan.target},
  onContinue:()=>{SES.focusStart=Date.now();SES.focusEnd=SES.focusStart+SES.plan.lens.focus*60e3;SES.lastReflect=Date.now();clearInterval(tickT);tickT=setInterval(tick,1000)}
};
SCREENS.reflect={
  body:()=>`<p class="ex-tag">The second observer</p><h2 class="ex-h">Step aside and watch your own mind for a moment</h2>
    <ul class="checks">${['I understand what I am doing right now','The way I am working is getting somewhere',`I am still on my target: ${SES.target}`].map(t=>`<li><label><input type="checkbox"> ${esc(t)}</label></li>`).join('')}</ul>
    <p class="muted">If any of these is a no, slow down or go back to the target. Then carry on.</p>`,
  foot:()=>footWrap('','',contBtn('Carry on'))
};
SCREENS.listen={
  body:e=>{
    const K=e.K;
    return `<p class="ex-tag">${ta('சிரவணம்')} · ${voiceText('Listen','Read aloud')}</p>
    <h2 class="ex-h">Kural ${K.n} · ${voiceText('Listen, then speak along','Read each line slowly')}</h2>
    ${kShow(K)}
    <div class="ls-acts spk"><button type="button" class="btn" data-pl="lplay">${SPK} Listen${e.heard?` <span class="tnum muted">×${e.heard}</span>`:''}</button><button type="button" class="btn" data-pl="lslow">Slowly</button></div>
    ${e.brief?'':`<div class="shadow"><p>${voiceText('Speak along with the voice, a beat behind. Try five or six passes.','This device has no Tamil voice. Read the couplet aloud three times, pausing at the end of each line.')}</p>
      <div class="sh-dots" role="group" aria-label="Times you have said it">${Array.from({length:6},(_,i)=>`<button type="button" class="sh-d${i<(e.sh||0)?' on':''}${i>2?' spk':''}" data-pl="shadow" data-i="${i}" aria-pressed="${i<(e.sh||0)}" aria-label="Pass ${i+1}"></button>`).join('')}</div>
      <p class="muted small">Mark a dot for each pass.</p></div>`}`;
  },
  foot:e=>footWrap('','',contBtn()),
  click:(a,b,e)=>{
    if(a==='lplay'||a==='lslow'){say(kText(e.K),a==='lslow');e.heard=(e.heard||0)+1;renderPlayer();return true}
    if(a==='shadow'){const n=+b.dataset.i+1;e.sh=e.sh===n?n-1:n;SFX.tap();renderPlayer();return true}
  },
  onShow:e=>{
    kHeard(e.K.n);addStudied(e.pearl||e.gap);
    if(canListen()&&prefs.auto){
      e.heard=1;
      setTimeout(()=>{if(SES?.queue[SES.i]===e&&!SES.confirm&&!document.hidden&&canListen())say(kText(e.K))},250);
    }
  }
};
const hasGuess=e=>Object.values(e.g||{}).some(v=>v.trim());
SCREENS.study={
  body:e=>{const L=e.L,f=e.fade,open=f==='full'||e.open,g=e.g||{};
    return `<p class="ex-tag">Worked example · ${esc(fadeLabel(f))}</p><h2 class="ex-h">${esc(L.theme)}</h2>
    ${kShow(kuralAt(L.n),1)}
    <div class="split"><p class="split-ta" lang="ta">${esc(L.split)}</p>${prefs.tr==='off'?'':`<p class="tr" style="margin:0 0 .2rem">${esc(tr(L.split))}</p>`}<p class="muted small" style="margin:0">${ta('பதம் பிரித்தது')}: the same kural with its sandhi undone, word by word.</p></div>
    ${f!=='full'&&!e.open?`<p class="note">${f==='half'?'Every other gloss is held back.':'All the glosses are held back.'} Write what you think each word means, then check. A wrong guess still helps.</p>`:''}
    <div class="wk-words">${L.words.map((w,i)=>{const hide=!open&&(f==='try'||(f==='half'&&i%2===1));
      return `<div class="wk-w"><div class="w-left"><span class="w-ta" lang="ta">${esc(w.t)}</span>${prefs.tr==='off'?'':`<span class="w-tr tr">${esc(tr(w.t))}</span>`}</div><div class="w-right">${hide
        ?`<label class="sr" for="wg${i}">Your guess for ${esc(w.t)}</label><input id="wg${i}" class="wk-guess" data-wi="${i}" placeholder="Your guess" autocomplete="off" value="${esc(g[i]||'')}">`
        :`<p class="w-g">${esc(w.g)}</p>${g[i]?`<p class="wk-yours">You guessed: ${esc(g[i])}</p>`:''}<p class="w-n">${esc(w.n)}</p>${w.m?`<p class="w-m"><span class="label">Today</span>${ta(w.m)}</p>`:''}`}</div></div>`}).join('')}</div>
    ${open?`<div class="wk-mean"><span class="label">Meaning</span><p>${esc(L.en)}</p><p class="ta-prose" lang="ta">${esc(L.ta)}</p></div>
      <div class="wk-gram"><h3>${esc(L.gram.t)}</h3><p>${esc(L.gram.b)}</p></div>
      <label class="fld"><span>Explain it to yourself: in a sentence, which word carries the main idea, and why?</span><textarea id="seIn" rows="2" placeholder="Saying it in your own words is what makes a worked example stick.">${esc(e.se||'')}</textarea></label>`:''}`},
  foot:e=>footWrap('','',e.fade==='full'||e.open?contBtn():`<button type="button" class="btn primary big" data-pl="wopen"${hasGuess(e)?'':' disabled'}>Check my guesses</button>`),
  click:(a,b,e)=>{if(a==='wopen'){e.open=true;renderPlayer();return true}},
  input:(ev,e)=>{
    const i=ev.target.dataset.wi;
    if(i!=null){
      e.g=e.g||{};e.g[i]=ev.target.value;
      $('#player [data-pl="wopen"]').disabled=!hasGuess(e);
    }
    if(ev.target.id==='seIn')e.se=ev.target.value;
  }
};
SCREENS.sstudy={
  body:e=>{const L=SOUND_LESSONS.find(x=>x.id===e.id);return `<p class="ex-tag">Stage 1 · Sound · ${ta(L.ta)}</p><h2 class="ex-h">${esc(L.title)}</h2>${soundStudyHTML(e.id,e.letter)}`},
  click:(a,b,e)=>{
    if(a!=='sound')return;
    e.letter=b.dataset.say;
    for(const tile of $$('#player [data-pl="sound"]'))tile.setAttribute('aria-pressed',String(b===tile));
    const example=$('#soundExample');
    example.innerHTML=soundExample(e.letter);
    example.scrollIntoView({block:'nearest'});
    return true;
  },
  foot:()=>footWrap('','',contBtn()),
  onShow:e=>addStudied(e.pearl||e.gap)
};
SCREENS.pstudy={
  body:e=>{const P=PBY[e.pid],PL=PLESSONS.find(x=>x.ids.includes(e.pid));return `<p class="ex-tag">Pattern · ${esc(PL.title)}</p>
    <div class="pat"><div class="pat-h"><span class="pat-form" lang="ta">${esc(P.form)}</span><h2 class="ex-h">${esc(P.name)}</h2></div>
    <p class="pat-n muted small">${patternCount(P.id)} feet of the Kural use its commonest forms.</p>
    <p>${taWrap(P.body)}</p>
    <div class="say-list">${P.ex.map(([w,n,g])=>`<div class="say-row"><span class="sw" lang="ta">${esc(w)}</span><span class="sg">${esc(g)} <span class="muted">· Kural ${n}</span></span><button type="button" class="icon spk" data-say="${esc(w)}" aria-label="Hear ${esc(w)}">${SPK}</button></div>`).join('')}</div></div>`},
  foot:()=>footWrap('','',contBtn()),
  onShow:e=>{if(e.pearl||e.gap)addStudied(e.pearl||e.gap)}
};
SCREENS.attempt={
  body:e=>{const K=e.K;return `<p class="ex-tag">${ta('மனனம்')} · Try first</p><h2 class="ex-h">What do you think Kural ${K.n} says?</h2>
    ${kShow(K,1)}
    ${e.open?`<div class="att-mine"><span class="label">Your reading</span><p>${e.text?esc(e.text):'<em>You looked first.</em>'}</p></div>
      <figure class="kpope"><blockquote><p>${esc(K.pope[0])}<br>${esc(K.pope[1])}</p></blockquote><figcaption>G. U. Pope, 1886</figcaption></figure>
      ${K.prose?`<figure class="kprose"><blockquote><p>${esc(K.prose)}</p></blockquote><figcaption>${proseBy(K.n)}</figcaption></figure>`:''}
      <div class="att-rate" role="group" aria-label="How close were you?"><span class="small">How close were you?</span>${['Close','Partly','Far off'].map((l,i)=>`<button type="button" class="chip-btn" data-pl="arate" data-v="${i}" aria-pressed="${e.rate===i}">${l}</button>`).join('')}</div>
      ${aiOn()&&e.text?`<div class="att-ai"><button type="button" class="btn small" data-pl="critique">Ask Claude to question my reading</button><div class="answer" id="critOut" hidden></div></div>`:''}`
    :`<label class="fld"><span>Any words you recognise, or a guess at the whole. Tamil or English.</span><textarea id="attIn" rows="3" placeholder="It seems to be about…">${esc(e.text||'')}</textarea></label>
      <p class="muted small">Guessing before you look makes the meaning stick, even when the guess is wrong.</p>`}`},
  foot:e=>footWrap('','',e.open?contBtn():`<button type="button" class="btn ghost" data-pl="alook">Show me first</button><button type="button" class="btn primary big" data-pl="ashow"${(e.text||'').trim().length<2?' disabled':''}>Check my reading</button>`),
  click:(a,b,e)=>{
    if(a==='ashow'||a==='alook'){if(a==='alook')e.text='';e.open=true;saveAttempt(e.K.n,e.text||'');renderPlayer();return true}
    if(a==='arate'){e.rate=+b.dataset.v;renderPlayer();return true}
    if(a==='critique'){aiInto($('#critOut'),critiquePrompt(e.K,e.text));return true}
  },
  input:(ev,e)=>{if(ev.target.id==='attIn'){e.text=ev.target.value;const b=$('#player [data-pl="ashow"]');if(b)b.disabled=e.text.trim().length<2}},
  onShow:e=>addStudied({kind:'kural',n:e.K.n})
};
SCREENS.collect={
  body:e=>{const K=e.K,f=kFreq(),fs=e.L?e.L.words.filter(w=>!isAffix(w)).map(w=>({w:w.t,g:w.g})):[...new Set(K.cirs.map(foot))].map(w=>({w,g:''})),sel=e.sel||{};
    return `<p class="ex-tag">Gather the words worth keeping</p><h2 class="ex-h">Which words of Kural ${K.n} will you keep?</h2>
    <p class="muted">Choose up to three. ${e.L?'Their glosses are filled in from the lesson; put them in your own words if you like.':'Write what each means in your own words, from your guess and the translation.'} Words that recur in the Kural are worth the most.</p>
    <div class="col-feet">${fs.map(({w,g})=>{const k=foot(w),has=state.wd['w:'+k]&&!state.wd['w:'+k].x,on=sel[k]!=null,n=f.get(k)||0;
      return `<button type="button" class="cf${on?' on':''}${has?' has':''}" data-pl="cf" data-w="${esc(k)}" data-g="${esc(g)}" aria-pressed="${on}"${has?' disabled':''}><span lang="ta">${esc(k)}</span>${has?'<small>in your words</small>':n>1?`<small>${n}× in the Kural</small>`:''}</button>`}).join('')}</div>
    ${Object.keys(sel).map(w=>`<label class="fld"><span><span lang="ta">${esc(w)}</span> means</span><input data-cg="${esc(w)}" value="${esc(sel[w])}" placeholder="In your own words" autocomplete="off"></label>`).join('')}
    <details class="col-ref"><summary>See the meaning again</summary><p class="kcard-pope">${esc(K.pope.join(' '))}</p>${K.prose?`<p class="muted small">${esc(K.prose)}</p>`:''}</details>`},
  foot:e=>footWrap('','',contBtn(Object.keys(e.sel||{}).length?'Keep these':'Skip')),
  click:(a,b,e)=>{if(a==='cf'){const w=b.dataset.w;e.sel=e.sel||{};if(e.sel[w]!=null)delete e.sel[w];else if(Object.keys(e.sel).length<3)e.sel[w]=b.dataset.g||'';SFX.tap();renderPlayer();return true}},
  input:(ev,e)=>{const w=ev.target.dataset.cg;if(w!=null)e.sel[w]=ev.target.value},
  onLeave:e=>{const s=e.sel||{};let any=false;for(const w in s){wdAdd(w,s[w],e.K.n);any=true}if(any)persist()}
};
SCREENS.explain={
  body:e=>{const K=kuralAt(e.n);return `<p class="ex-tag">${ta('ஆக்கம்')} · Output</p><h2 class="ex-h">Teach Kural ${K.n} to a friend</h2>
    <p class="muted">Write what it says and why it matters, as you would tell it. Tamil if you can; where a word is missing, say it another way in Tamil before you reach for English. Use one of its words if you can.</p>
    ${kShow(K,1)}
    <label class="sr" for="exIn">Your explanation</label><textarea id="exIn" class="ex-type" rows="5" placeholder="இந்தக் குறள் சொல்வது…">${esc(e.text||'')}</textarea>${dictBtn('exIn')}
    ${aiOn()?`<div class="att-ai"><button type="button" class="btn small" data-pl="prompts"${(e.text||'').trim().length<15?' disabled':''}>Ask Claude for prompts, not answers</button><div class="answer" id="promptOut" hidden></div><p class="muted small">Claude will point at what to fix and let you fix it yourself. Then revise your text above.</p></div>`:`<details class="col-ref"><summary>Compare with the translation</summary><p class="kcard-pope">${esc(K.pope.join(' '))}</p></details>`}`},
  foot:()=>footWrap('','',contBtn('Done')),
  click:(a,b,e)=>{if(a==='prompts'){aiInto($('#promptOut'),outputPrompt(kuralAt(e.n),e.text));return true}},
  input:(ev,e)=>{if(ev.target.id==='exIn'){e.text=ev.target.value;const b=$('#player [data-pl="prompts"]');if(b)b.disabled=e.text.trim().length<15}}
};
function outputPrompt(K,text){
  return `You are a Tamil tutor using prompts, not recasts. ${AI_RULES}

The learner is explaining Kural ${K.n} in their own words, as output practice.
Kural: ${K.lines.map(l=>l.join(' ')).join(' / ')}
Meaning (G. U. Pope): ${K.pope.join(' ')}
Their text: """${cleanLearner(text)}"""

In under 120 words: for up to two problems, in their Tamil or in their understanding, give a clue (an elicitation, a question, or a note such as "check the ending of …") and ask them to fix it themselves. Never write the corrected sentence. Where they used English, invite them to say that idea another way in simple Tamil. Close with one short line of encouragement. Write every Tamil word in Tamil script with a romanized reading in parentheses. No headings.`;
}
SCREENS.flash={graded:true,
  body:e=>{const w=state.wd[e.id]||{ta:'?',g:''},K=w.n?kuralAt(w.n):null;
    const ctx=K?K.lines.map(l=>l.map(c=>foot(c)===w.ta?`<mark>${esc(c)}</mark>`:esc(c)).join(' ')).join('<br>'):'';
    return `<p class="ex-tag">Your words</p><h2 class="ex-h">What does this mean?</h2>
    <div class="ex-big"><button type="button" class="aud" data-say="${esc(w.ta)}" aria-label="Hear it">${SPK}</button><span class="ex-big-ta" lang="ta">${esc(w.ta)}</span></div>${trLine(w.ta,'ex-tr center')}
    ${K?`<p class="q-kural" lang="ta">${ctx}</p><p class="muted small center">Kural ${K.n}</p>`:''}
    ${e.open?`<div class="fl-back"><span class="label">Your gloss</span><p>${esc(w.g)}</p></div>`:''}`},
  foot:e=>e.open?footWrap('','',`<button type="button" class="btn" data-pl="fno">Not yet</button><button type="button" class="btn primary big" data-pl="fyes">I knew it</button>`):footWrap('','',`<button type="button" class="btn primary big" data-pl="fshow">Show</button>`),
  click:(a,b,e)=>{if(a==='fshow'){e.open=true;renderPlayer();return true}if(a==='fyes'||a==='fno'){gradeCustom(a==='fyes',true);return true}},
  enter:e=>{if(!e.open){e.open=true;renderPlayer()}}
};
SCREENS.fintro={
  body:()=>`<p class="ex-tag">${ta('நிதித்தியாசனம்')} · Fluency</p><h2 class="ex-h">Known kurals only, a little faster each time</h2>
    <p class="muted">Nothing new here. For each, you see the first foot: say the whole kural aloud as smoothly as you can${dict&&dictTa?', speak it to the page,':''} or type it. Aim for flow, not perfection, and keep English out of it.</p>`,
  foot:()=>footWrap('','',contBtn('Start'))
};
SCREENS.recite={graded:true,
  body:e=>{const K=e.K;return `<p class="ex-tag">Fluency · Kural ${K.n}</p><h2 class="ex-h">Say it all, smoothly</h2>
    <p class="rc-cue"><span lang="ta">${esc(K.cirs[0])}</span> …</p>
    <label class="sr" for="rcIn">Type it, or say it aloud</label><textarea id="rcIn" class="ex-type ta-type" rows="2" placeholder="Say it aloud, or type it here"${e.open?' disabled':''}>${esc(e.text||'')}</textarea>${e.open?'':dictBtn('rcIn')}
    <p class="rc-time muted small"><span id="rcT" class="tnum">${e.open?e.secs:0}</span> s</p>
    ${e.open?`<div class="rc-ans">${kShow(K,1)}${e.text?`<p class="small">Your words matched ${Math.round(100*simTa(e.text,kText(K)))}% of its sounds.</p>`:''}</div>`:''}`},
  foot:e=>e.open?footWrap('','',`<button type="button" class="btn" data-pl="rc" data-v="0">Forgot</button><button type="button" class="btn" data-pl="rc" data-v="1">Hesitant</button><button type="button" class="btn primary big" data-pl="rc" data-v="2">Fluent</button>`):footWrap('','',`<button type="button" class="btn primary big" data-pl="rshow">Check</button>`),
  click:(a,b,e)=>{if(a==='rshow'){e.open=true;e.secs=Math.round((Date.now()-e.t0)/1000);clearInterval(e.iv);if(dictFor&&dict)dict.stop().catch(()=>{});renderPlayer();return true}
    if(a==='rc'){const v=+b.dataset.v;SES.flu=(SES.flu||[]);SES.flu.push(v);gradeCustom(v===2,true);return true}},
  input:(ev,e)=>{if(ev.target.id==='rcIn')e.text=ev.target.value},
  onShow:e=>{e.t0=Date.now();clearInterval(e.iv);e.iv=setInterval(()=>{const x=$('#rcT');if(x&&!e.open)x.textContent=Math.round((Date.now()-e.t0)/1000)},1000)},
  onLeave:e=>clearInterval(e.iv)
};
SCREENS.read={
  body:e=>{const C=chapterAt(e.c),unk=e.unk||{},op=e.op||{};return `<p class="ex-tag">${ta('சிரவணம்')} · Read for meaning</p><h2 class="ex-h">Chapter ${e.c}, <span lang="ta">${esc(C.ta)}</span>, straight through</h2>
    <p class="muted">Read for the sense, in Tamil, without stopping to translate. Tap any foot you do not know: it goes to your words, to gloss later.</p>
    <div class="actions"><button type="button" class="btn spk" data-pl="rplay">${SPK} Hear the chapter</button></div>
    <div class="rd">${chKurals(e.c).map((n,i)=>{const K=kuralAt(n);return `<div class="rd-k${e.cur===i?' cur':''}" id="rd${i}"><span class="rd-n tnum">${n}</span><div><p class="rd-ta" lang="ta">${K.lines.map(l=>l.map(c=>`<button type="button" class="rd-f${unk[foot(c)]?' unk':''}" aria-pressed="${!!unk[foot(c)]}" data-pl="unk" data-c="${esc(foot(c))}" data-n="${n}">${esc(c)}</button>`).join(' ')).join('<br>')}</p>${prefs.taOnly?'':op[n]?`<p class="rd-en">${esc(K.pope.join(' '))}</p>`:`<button type="button" class="linkbtn small" data-pl="ropen" data-n="${n}">Meaning</button>`}</div></div>`}).join('')}</div>`},
  foot:e=>footWrap('',Object.keys(e.unk||{}).length?`<span class="small">${Object.keys(e.unk).length} to gloss later</span>`:'',contBtn('Done reading')),
  click:(a,b,e)=>{
    if(a==='unk'){e.unk=e.unk||{};const c=b.dataset.c;if(e.unk[c])delete e.unk[c];else e.unk[c]=+b.dataset.n;b.classList.toggle('unk',!!e.unk[c]);const fb=$('#player .pl-fb');if(fb)fb.innerHTML=Object.keys(e.unk).length?`<span class="small">${Object.keys(e.unk).length} to gloss later</span>`:'';return true}
    if(a==='ropen'){e.op=e.op||{};e.op[b.dataset.n]=1;renderPlayer();return true}
    if(a==='rplay'){const ns=chKurals(e.c);sayLines(ns.map(n=>kText(kuralAt(n))),i=>{e.cur=i;$$('#player .rd-k').forEach((x,j)=>x.classList.toggle('cur',j===i));const x=$('#rd'+i);if(x)x.scrollIntoView({block:'center',behavior:reduced()?'auto':'smooth'})},()=>{e.cur=null;$$('#player .rd-k').forEach(x=>x.classList.remove('cur'))});return true}
  },
  onLeave:e=>{stopSay();const u=e.unk||{};let any=false;for(const c in u){const id='w:'+c;if(!state.wd[id]||state.wd[id].x){wdAdd(c,'',u[c]);any=true}}if(any)persist()}
};
SCREENS.teach={
  body:e=>{const it=e.it,isK=it.kind==='kural'||it.kind==='worked',K=isK?kuralAt(it.n):null,I=isK?null:pearlInfo(it);
    const head=`<p class="ex-tag">Teach back · closed book</p><h2 class="ex-h">${isK?`From memory: Kural ${K.n}`:`From memory: ${esc(I.title)}`}</h2>
      <p class="muted">${isK?`Chapter ${K.ch}, <span lang="ta">${esc(chapterAt(K.ch).ta)}</span>. `:''}Close everything else. Say it aloud as if to an empty room, or write it.</p>`;
    if(!e.open)return head+(isK?`<label class="fld"><span>The kural, as you remember it</span><textarea id="tbK" class="ta-type" rows="2" placeholder="Tamil script or English letters">${esc(e.k||'')}</textarea></label>${dictBtn('tbK')}
      <label class="fld"><span>What it teaches, as if to a friend</span><textarea id="tbE" rows="3">${esc(e.x||'')}</textarea></label>${dictBtn('tbE')}`
      :`<label class="fld"><span>What you learned, with an example</span><textarea id="tbE" rows="4">${esc(e.x||'')}</textarea></label>${dictBtn('tbE')}`);
    const ref=isK?`${kShow(K,1)}${prefs.taOnly?'':`<p class="kcard-pope">${esc(K.pope.join(' '))}</p>`}${e.k?`<p class="small">Your recall matched <b>${Math.round(100*e.sim)}%</b> of its sounds.</p>`:''}`
      :`<div class="tb-ref">${it.kind==='sound'?`<p>${taWrap(SOUND_SUMMARY[it.id]||'')}</p>`:PLESSONS.find(x=>x.id===it.id).ids.map(id=>{const P=PBY[id];return `<p><b lang="ta">${esc(P.form)}</b> ${esc(P.name)}: ${taWrap(P.ex[0][0])} “${esc(P.ex[0][2])}”</p>`}).join('')}</div>`;
    return head+`${e.x?`<div class="att-mine"><span class="label">You said</span><p>${esc(e.x)}</p></div>`:''}${ref}
      <div class="att-rate" role="group" aria-label="How well did you explain it?"><span class="small">How well did you explain it?</span>${['Clearly','Partly','I could not'].map((l,i)=>`<button type="button" class="chip-btn" data-pl="trate" data-v="${i}" aria-pressed="${e.rate===i}">${l}</button>`).join('')}</div>`;
  },
  foot:e=>e.open?footWrap('',e.rate==null?'<span class="small">Rate your explanation to go on.</span>':'',contBtn('Continue',e.rate==null)):footWrap('','',`<button type="button" class="btn ghost" data-pl="topen">I cannot recall it</button><button type="button" class="btn primary big" data-pl="topen" data-c="1">Compare</button>`),
  click:(a,b,e)=>{
    if(a==='topen'){if(dictFor&&dict)dict.stop().catch(()=>{});const it=e.it;if((it.kind==='kural'||it.kind==='worked')&&e.k)e.sim=simTa(e.k,kText(kuralAt(it.n)));else e.sim=0;e.open=true;renderPlayer();return true}
    if(a==='trate'){e.rate=+b.dataset.v;renderPlayer();return true}
  },
  input:(ev,e)=>{if(ev.target.id==='tbK')e.k=ev.target.value;if(ev.target.id==='tbE')e.x=ev.target.value},
  onLeave:e=>{if(!e.open)return;const isK=e.it.kind==='kural'||e.it.kind==='worked';SES.teachRes=SES.teachRes||[];
    SES.teachRes.push({it:e.it,sim:e.sim,rate:e.rate,gap:e.rate!==0||(isK&&(e.k||'').trim()!==''&&e.sim<0.9)})}
};
SCREENS.rest={
  body:e=>`<div class="rest"><p class="ex-tag">${ta('வைராக்கியம்')} · Let go</p><h2 class="ex-h">${e.done?'Rest complete':'Stop here, even mid-thought'}</h2>
    <p class="muted">${e.done?'Today\'s work has had its quiet time to settle.':`For ${e.min} minutes take in nothing: eyes closed, or looking out of a window, or a slow walk. No phone, no feeds, no podcasts. This quiet is when today's work settles into memory, and when a stuck problem often comes loose.`}</p>
    <div class="rest-t tnum" id="restT" role="timer">${e.done?ICON.check:fmtTime(e.min*60)}</div></div>`,
  foot:e=>footWrap('','',e.done?contBtn('Finish'):SES&&SES.kind==='study'?`<button type="button" class="btn ghost" data-pl="continue">Skip the rest</button>`:`<button type="button" class="btn ghost" data-pl="continue" disabled>Resting…</button>`),
  onShow:e=>{stopSay();clearInterval(tickT);const t0=Date.now(),total=e.min*60;e.done=false;SFX.bell();
    clearInterval(restT);restT=setInterval(()=>{if(!SES||SES.queue[SES.i]!==e){clearInterval(restT);return}const left=Math.round(total-(Date.now()-t0)/1000),x=$('#restT');
      if(left<=0){clearInterval(restT);e.done=true;SFX.bell();renderPlayer();return}if(x)x.textContent=fmtTime(left)},1000)},
  onLeave:()=>clearInterval(restT)
};
const STRAND_COL={i:'var(--s-i)',l:'var(--s-l)',o:'var(--s-o)',u:'var(--s-u)'};
function strandBarsHTML(o,cap){
  const tot=STRANDS.reduce((a,s)=>a+(o[s.k]||0),0);
  return `<figure class="sbars"><figcaption class="sr">${esc(cap||'Time by strand')}</figcaption>${STRANDS.map(s=>{const v=o[s.k]||0,p=tot?v/tot:0;
    return `<div class="sb-row"><span class="sb-lab">${esc(s.name)} <span class="muted small">${esc(s.vk)}</span></span><span class="sb-track"><i class="sb-fill" style="width:${(100*p).toFixed(1)}%;background:${STRAND_COL[s.k]}"></i><i class="sb-goal" aria-hidden="true"></i></span><span class="sb-v tnum">${Math.round(v/60)} min · ${Math.round(100*p)}%</span></div>`}).join('')}
    <p class="sb-note muted small">The line marks an even quarter each, the balance the method aims for over a week.</p></figure>`;
}
SCREENS.summary={
  body:()=>{const R=SES,mins=Math.round(R.focusSecs/60),gs=gaps(),P=R.pearlDone;
    return `<div class="sum">${kolamSVG()}<h2 class="end-h">${R.kind==='sitting'?'Sitting complete':'Done'}</h2><p class="end-ta" lang="ta">${R.kind==='sitting'?'அமர்வு நிறைந்தது':'நிறைவு'}</p>
    <div class="sum-stats"><div><b class="tnum">${mins}</b><span>minutes of focus</span></div><div><b class="tnum">${R.ok}</b><span>answers right</span></div>${R.kind==='sitting'?`<div><b class="tnum">${R.w}</b><span>returns to the target</span></div>`:''}</div>
    ${P?`<p class="sum-p">${ICON.pearl} <span>Finished: <b>${esc(pearlInfo(P).title)}</b></span></p>`:''}
    ${R.pendingPearl?`<p class="sum-p">You reached the end of the focus block. Pick up ${esc(pearlInfo(R.pendingPearl).title)} next time.</p>`:''}
    ${R.pearlFailed?`<p class="sum-p">${ICON.lock} <span>Not finished yet: <b>${esc(pearlInfo(R.pearlFailed).title)}</b> — some answers still need work, so it stays on your path for next time.</span></p>`:''}
    ${R.kind==='sitting'&&R.w?`<p class="muted small">Every return from a wandering mind is a repetition of the real exercise.</p>`:''}
    ${strandBarsHTML(R.str,'This sitting by strand')}
    ${R.kind==='sitting'?(gs.length?`<div class="sum-gaps"><p class="eyebrow">Next sitting opens with</p><ul>${gs.map(g=>`<li>${esc(g.kind==='kural'||g.kind==='worked'?`Kural ${g.n}`:pearlInfo(g).title)}</li>`).join('')}</ul></div>`:`<p class="muted small">The teach-back found no gaps.</p>`):''}</div>`},
  foot:()=>footWrap('','',`<button type="button" class="btn primary big" data-pl="close">Close</button>`),
  onShow:()=>{applyRun();stopTimers()}
};
function kolamSVG(){
  let p='',d='';
  for(let i=0;i<8;i++)p+=`<path class="kp" style="--d:${(i*.07).toFixed(2)}s" transform="rotate(${i*45} 60 60)" d="M60 58C50 46 51 30 60 19c9 11 10 27 0 39z"/>`;
  for(let i=0;i<8;i++){const a=(i*45+22.5)*Math.PI/180;d+=`<circle cx="${(60+44*Math.cos(a)).toFixed(1)}" cy="${(60+44*Math.sin(a)).toFixed(1)}" r="2.8"/>`}
  return `<svg class="kolam" viewBox="0 0 120 120" aria-hidden="true"><g class="kps">${p}</g><circle class="kc" cx="60" cy="60" r="6"/><g class="kd">${d}</g></svg>`;
}

/* ---------- the assimilation audit: unaided, closed book, no Claude ---------- */
function auditPool(){const k=kKnown();return k.length>=3?k:Object.keys(state.kr).map(Number).filter(n=>kp(n)>=2)}
function unseenChapter(){const cs=[];for(let c=1;c<=K_CH;c++)if(chTested(c)===0&&c!==ancCh())cs.push(c);return cs.length?pick(cs):Math.ceil(Math.random()*K_CH)}
function startAudit(){
  const pool=auditPool();if(pool.length<3){toast('Study at least three kurals before an audit.');return}
  const ks=shuffle(pool).sort((a,b)=>(kOf(b).b||0)-(kOf(a).b||0)).slice(0,5);
  const q=[{t:'aintro'},...shuffle(ks).map(n=>Object.assign(exKType(kuralAt(n),true),{noRetry:true})),{t:'aread',c:unseenChapter(),strand:'i'},{t:'aexplain',n:pick(ks),strand:'o'},{t:'aresult'}];
  startRun({kind:'audit',queue:q,ascore:[]});
}
SCREENS.aintro={
  body:()=>`<p class="ex-tag">Assimilation audit</p><h2 class="ex-h">Prove it to yourself, without help</h2>
    <p>Every four to six weeks the method asks for an honest, unaided check, so fluent-feeling review cannot fool you. Three parts, about fifteen minutes, closed book, and no Claude:</p>
    <ol class="aud-list"><li><b>Recall.</b> Write or say a few of your kurals from their meaning alone.</li><li><b>An unseen chapter.</b> Read a chapter you have never studied and mark every foot you do not know.</li><li><b>Explain.</b> Explain one kural for up to five minutes, in Tamil as far as you can.</li></ol>
    <p class="muted small">If it shows gaps, new material pauses for a week while you reinforce what you have. You can lift that pause yourself.</p>`,
  foot:()=>footWrap('','',contBtn('Begin'))
};
SCREENS.aread={
  body:e=>{const C=chapterAt(e.c),unk=e.unk||{};let n=0;return `<p class="ex-tag">Audit · part 2</p><h2 class="ex-h">An unseen chapter: ${e.c}, <span lang="ta">${esc(C.ta)}</span></h2>
    <p class="muted">Read it in Tamil. Tap every foot you could not explain. Be strict: the count is only for you.</p>
    <div class="rd">${chKurals(e.c).map(k=>{const K=kuralAt(k);return `<div class="rd-k"><span class="rd-n tnum">${k}</span><p class="rd-ta" lang="ta">${K.lines.map(l=>l.map(c=>{n++;return `<button type="button" class="rd-f${unk[n]?' unk':''}" aria-pressed="${!!unk[n]}" data-pl="aunk" data-i="${n}">${esc(c)}</button>`}).join(' ')).join('<br>')}</p></div>`}).join('')}</div>`},
  foot:e=>footWrap('',`<span class="small tnum" id="aunkN">${Object.keys(e.unk||{}).length} unknown</span>`,contBtn('Done')),
  click:(a,b,e)=>{if(a==='aunk'){e.unk=e.unk||{};const i=b.dataset.i;if(e.unk[i])delete e.unk[i];else e.unk[i]=1;b.classList.toggle('unk',!!e.unk[i]);const x=$('#aunkN');if(x)x.textContent=`${Object.keys(e.unk).length} unknown`;return true}},
  onLeave:e=>{const tot=chKurals(e.c).reduce((a,n)=>a+(kuralAt(n).seers||kuralAt(n).cirs).length,0);SES.acov=1-Object.keys(e.unk||{}).length/tot;SES.ach=e.c}
};
SCREENS.aexplain={
  body:e=>{const K=kuralAt(e.n);return `<p class="ex-tag">Audit · part 3</p><h2 class="ex-h">Explain Kural ${K.n}, without notes</h2>
    ${kShow(K,1)}
    <p class="muted">Up to five minutes. Explain what it says and why it matters, in Tamil as far as you can; when a word is missing, say it another way rather than switching to English. Speak aloud, or write.</p>
    <p class="rc-time tnum" id="aexT">5:00</p>
    <textarea id="aexIn" class="ex-type" rows="5">${esc(e.text||'')}</textarea>${dictBtn('aexIn')}
    <div class="aud-q"><p class="small"><b>How did it go?</b></p>
      ${[['flow','Did you keep going?',['I kept going','I got stuck']],['l1','English?',['None','A little','A lot']],['fix','When you slipped, did you correct yourself?',['Yes','No','No slips']]].map(([k,q,os])=>`<div class="att-rate" role="group" aria-label="${esc(q)}"><span class="small">${esc(q)}</span>${os.map((o,i)=>`<button type="button" class="chip-btn" data-pl="arq" data-k="${k}" data-v="${i}" aria-pressed="${(e.r||{})[k]===i}">${esc(o)}</button>`).join('')}</div>`).join('')}</div>`},
  foot:e=>{const r=e.r||{};const ok=r.flow!=null&&r.l1!=null&&r.fix!=null;return footWrap('',ok?'':'<span class="small">Answer the three questions to finish.</span>',contBtn('See the result',!ok))},
  click:(a,b,e)=>{if(a==='arq'){e.r=e.r||{};e.r[b.dataset.k]=+b.dataset.v;renderPlayer();return true}},
  input:(ev,e)=>{if(ev.target.id==='aexIn')e.text=ev.target.value},
  onShow:e=>{const t0=Date.now();clearInterval(e.iv);e.iv=setInterval(()=>{const x=$('#aexT');const left=300-Math.round((Date.now()-t0)/1000);if(x)x.textContent=left>0?fmtTime(left):'Time';if(left<=0)clearInterval(e.iv)},1000)},
  onLeave:e=>{clearInterval(e.iv);SES.ar=e.r||{}}
};
SCREENS.aresult={
  body:()=>{const R=SES,sc=R.ascore,rec=sc.length?sc.reduce((a,x)=>a+x.s,0)/sc.length:0,cov=R.acov==null?null:R.acov,r=R.ar||{};
    const pass=rec>=0.8&&(cov==null||cov>=0.95)&&r.flow===0&&r.l1!==2;
    if(!R.saved){R.saved=1;const id='a'+Date.now();state.aud[id]={t:Date.now(),pass,recall:Math.round(rec*100),cov:cov==null?null:Math.round(cov*1000)/10,ch:R.ach||0,flow:r.flow,l1:r.l1,fix:r.fix};persist()}
    return `<div class="sum"><h2 class="end-h">${pass?'Audit passed':'The audit found gaps'}</h2>
    <div class="aud-res">
      <div><b class="tnum">${Math.round(rec*100)}%</b><span>recall of your kurals, by sound</span><small>Standard: 80% or more</small></div>
      <div><b class="tnum">${cov==null?'–':(Math.round(cov*1000)/10)+'%'}</b><span>of an unseen chapter you could read</span><small>Comfortable reading needs 98%; 95% is the threshold for learning from it</small></div>
      <div><b>${['Kept going','Got stuck'][r.flow]||'–'}</b><span>explaining, English used: ${['none','a little','a lot'][r.l1]||'–'}</span><small>Standard: steady flow without falling back on English</small></div>
    </div>
    <p>${pass?'You are carrying the fragrance, not only the sandalwood. Keep going: take up the next chapter.':'For the next seven days, new material pauses. Sittings will review, recite and read what you already have, until it holds. You can lift the pause on the Record page if you disagree.'}</p>
    <p class="muted small">Unseen chapters will read slowly for a long time: the Kural's vocabulary is vast, and most of its words occur only once. Watch the number rise over months, not weeks.</p></div>`},
  foot:()=>footWrap('','',`<button type="button" class="btn primary big" data-pl="close">Close</button>`)
};
