/* ───────────── the player ─────────────
   One run is a queue of screens: questions, plus the method's own screens (breath, listening, worked
   examples, attempts, teach-back, rest) registered in SCREENS by sitting.js. A wrong answer comes back
   a few screens later, up to twice; errors are friction that brings knowledge out, never a verdict. */
let SES=null;
const PRAISE=[['சரி','Right'],['நன்று','Good'],['ஆம்','Yes'],['அருமை','Well done']];
function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function optsFrom(right,cands,key){const seen=new Set([key(right)]),out=[right];for(const c of cands){if(c==null)continue;const k=key(c);if(seen.has(k))continue;seen.add(k);out.push(c);if(out.length===4)break}return shuffle(out)}
function extraTiles(ans,cands,n,lower){const have=new Set(ans.map(t=>lower?t.toLowerCase():t)),out=[];for(const t of cands){const k=lower?t.toLowerCase():t;if(have.has(k))continue;have.add(k);out.push(t);if(out.length>=n)break}return out}
const fmtTime=s=>`${Math.floor(s/60)}:${pad2(s%60)}`;
const canListen=()=>!!speech&&!(prefs.noListenUntil>Date.now());
const SCREENS={};

/* ---------- checking Tamil typed in script or in English letters, by sound ---------- */
const romanize=x=>trWith(spokenWord,String(x));
const SKEL=[[/zh/g,'l'],[/ndr/g,'nr'],[/ttr/g,'tr'],[/rr/g,'tr'],[/ng/g,'nk'],[/nj/g,'ns'],[/sh/g,'s'],[/ch/g,'s'],[/th/g,'t'],[/dh/g,'t'],[/ph/g,'p'],[/kh/g,'k'],[/gh/g,'k'],
  [/[bp]/g,'p'],[/[dt]/g,'t'],[/[gk]/g,'k'],[/[jcs]/g,'s'],[/[vw]/g,'v'],[/aa/g,'a'],[/ee/g,'i'],[/ii/g,'i'],[/oo/g,'u'],[/uu/g,'u'],[/ai/g,'e'],[/ay/g,'e'],[/ei/g,'e'],[/au/g,'o'],[/([a-z])\1+/g,'$1'],[/y/g,'i'],[/e/g,'i'],[/o/g,'u']];
function skel(x){x=String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z\s]/g,' ');for(const [a,b] of SKEL)x=x.replace(a,b);return x.replace(/\s+/g,' ').trim()}
const nT=x=>String(x).normalize('NFC').replace(/[.,!?;:“”"‘’'()\-–—]/g,' ').replace(/\s+/g,' ').trim();
// how much of a kural's sound a typed or spoken attempt matches, from 0 to 1.
// Tamil script is scored on its own graphemes, so length and retroflex errors count;
// romanized input is scored by sound skeleton, forgiving spelling variation.
function simTa(a,b){
  if(/[஀-௿]/.test(a)&&/[஀-௿]/.test(b)){
    const sig=s=>units(nT(s)).map(u=>u.raw!==undefined?'':u.ay?'ஃ':u.c?u.c+(u.v>=0?SIGN_LIST[u.v]:'்'):VOWELS[u.v]);
    const x=sig(a),y=sig(b);if(!y.length)return 0;
    return Math.max(0,1-lev(x,y)/Math.max(x.length,y.length));
  }
  const x=skel(romanize(a)).replace(/ /g,''),y=skel(romanize(b)).replace(/ /g,'');if(!y)return 0;return Math.max(0,1-lev(x,y)/Math.max(x.length,y.length))}

/* ---------- wrapping the kural lesson questions (kural-page.js) as player questions ---------- */
function exFromQ(q,noTr){
  return{t:'pick',prompt:q.prompt,big:q.big,kural:q.kural,quote:q.quote,noTr:!!noTr,audio:q.big&&/[஀-௿]/.test(q.big)?q.big:null,
    opts:q.opts.map(o=>({label:o,lang:q.lang,sub:q.lang==='ta'&&!noTr?tr(o):''})),ans:q.ans,explain:q.explain,key:q.key,kn:q.kn,strand:'l'};
}
// recall questions on one of the worked kurals
function kuralExercises(L){
  const cards=shuffle(CARD_WORDS.filter(w=>w.Ls.includes(L))).slice(0,3),ex=[];
  cards.forEach(c=>{const w=inLesson(c,L);ex.push(exFromQ(Object.assign(qMeaning(w,L),{key:'kw:'+c.id})))});
  ex.push(exFromQ(Object.assign(qComplete(L),{key:'kq:c:'+L.n})));
  L.lines.forEach((line,li)=>{
    const ans=line.map(clean),others=extraTiles(ans,shuffle(LESSONS.filter(x=>x!==L)).flatMap(x=>x.cirs.map(clean)),2,false);
    ex.push({t:'build',prompt:`Put line ${li+1} back in order`,lang:'ta',tiles:shuffle([...ans,...others]),answers:[ans],answerText:ans.join(' '),explain:`Kural ${L.n}, line ${li+1}.`,strand:'l'});
  });
  ex.push(prefs.taOnly?exKWhich(kuralAt(L.n)):exFromQ(Object.assign(qWhich(L),{key:'kq:w:'+L.n})));
  return ex.map(e=>Object.assign(e,{kn:L.n}));
}

/* ---------- a run ---------- */
function startRun(o){
  const q=(o.queue||[]).filter(Boolean);if(!q.length)return;
  if(o.kind==='sitting'||q.some(e=>e.pearl))rememberStart();
  if(SES)closePlayer(true);
  SES=Object.assign({kind:'study',i:0,doneN:0,ok:0,bad:0,redeemed:0,start:Date.now(),missed:[],kseen:{},kmap:{},str:{i:0,l:0,o:0,u:0},w:0,studied:[],phase:'ask'},o,{queue:q.map(e=>Object.assign({},e))});
  SES.total=SES.queue.filter(e=>e.t!=='mark').length;
  openPlayer();showEx();
}
function openPlayer(){
  let el=$('#player');
  if(!el){el=document.createElement('div');el.id='player';el.className='player';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Sitting');document.body.appendChild(el);el.addEventListener('click',onPlayerClick);el.addEventListener('input',onPlayerInput)}
  closePlayer._trig=document.activeElement;
  el.setAttribute('aria-label',({study:'Study',lab:'Pronunciation lab',audit:'Audit',sitting:'Sitting'})[SES.kind]);
  el.hidden=false;document.body.classList.add('in-player');setPageInert(true);
}
function setPageInert(on){
  for(const el of $$('.top,.bnav,.foot,.skip-link,#app,#saveWarning'))el.inert=on;
}
// Rendering a screen replaces its controls. Match the whole action (including
// its word, option index, etc.) so focus doesn't jump to the first button.
function matchingControl(root,previous){
  if(!previous)return null;
  if(previous.id)return document.getElementById(previous.id);
  const attrs=Object.entries(previous.dataset);
  if(!attrs.length)return null;
  return $$('button,a,input,textarea',root).find(el=>attrs.every(([k,v])=>el.dataset[k]===v));
}
function leaveScreen(){
  if(!SES)return;const e=SES.queue[SES.i],S=e&&SCREENS[e.t];
  if(dictFor&&dict){dictFor=null;dict.stop().catch(()=>{})}
  if(S&&S.onLeave&&!e._left){e._left=true;S.onLeave(e)}
}
function endRunApply(){leaveScreen();if(typeof applyRun==='function')applyRun()}
function closePlayer(quiet){
  const trigger=closePlayer._trig;closePlayer._trig=null;
  if(SES){accrueStop();leaveScreen();stopTimers()}
  if(explCtl){explCtl.abort();explCtl=null}
  stopSay();SES=null;const el=$('#player');if(el){el.hidden=true;el.innerHTML=''}
  document.body.classList.remove('in-player');setPageInert(false);
  if(!quiet){
    render(false);
    (matchingControl(app,trigger)||app).focus({preventScroll:true});
  }
}
// The record and the summary share one clock. Only time spent on a visible
// study screen counts. Settling, setup and rest have no strand.
function accrueStart(e){
  SES.cur={s:e.strand,focus:SES.kind==='sitting'?!!inFocus():!!e.strand,t0:document.hidden?null:Date.now()};
}
function accrueStop(){
  const c=SES&&SES.cur;if(!c||c.t0==null)return;
  const dt=Math.max(0,Math.min(1800,(Date.now()-c.t0)/1000));
  if(c.s)SES.str[c.s]+=dt;
  if(c.focus)SES.focusSecs=(SES.focusSecs||0)+dt;
  c.t0=null;
}
document.addEventListener('visibilitychange',()=>{
  if(!SES||!SES.cur)return;
  if(document.hidden)accrueStop();
  else if(!SES.confirm&&SES.cur.t0==null)SES.cur.t0=Date.now();
});
function showEx(){
  accrueStop();
  let e=SES.queue[SES.i];
  while(e&&e.t==='mark'){runMark(e);SES.i++;e=SES.queue[SES.i]}
  if(!e)return closePlayer();
  Object.assign(SES,{phase:'ask',sel:null,built:[],typed:'',result:null,confirm:false});
  if(e.t==='match'){const n=e.pairs.length;SES.m={L:shuffle(idx(n)),R:shuffle(idx(n)),sl:null,sr:null,done:new Set(),flash:null,missed:false}}
  if(e.pearl){SES.pendingPearl=e.pearl;SES.priorMisses=SES.bad-SES.redeemed}
  const S=SCREENS[e.t];if(S&&S.onShow)S.onShow(e);
  accrueStart(e);
  renderPlayer(true);
  if(e.audio&&canListen()&&(e.audioOnly||prefs.auto))say(e.audio,false,e.voice?{voice:e.voice}:null);
  const f=$('#player .pl-body');if(f)f.scrollTop=0;
}
function canCheck(e){
  if(e.t==='pick')return SES.sel!=null;
  if(e.t==='build')return SES.built.length>0;
  if(e.t==='typeta')return !!(SES.typed||'').trim();
  return false;
}
function check(){
  const e=SES.queue[SES.i];if(SES.phase!=='ask'||!canCheck(e))return;
  let ok=false,almost=false,given='',more={};
  if(e.t==='pick'){ok=SES.sel===e.ans;given=e.opts[SES.sel].label}
  else if(e.t==='build'){
    const toks=SES.built.map(i=>e.tiles[i]);
    ok=e.answers.some(a=>a.length===toks.length&&a.every((t,j)=>t===toks[j]));given=toks.join(' ');
  }else if(e.t==='typeta'){
    const raw=SES.typed.trim(),isTa=/[஀-௿]/.test(raw);given=raw;
    if(e.sim){const sc=Math.max(...e.accept.map(a=>simTa(raw,a)));ok=sc>=0.85;almost=ok&&sc<0.97;more={score:sc,latin:!isTa};if(SES.kind==='audit')SES.ascore.push({n:e.kn,s:sc})}
    else{
      let hit=isTa?e.accept.find(a=>nT(a)===nT(raw)):null;
      if(hit)ok=true;
      else{const sk=skel(romanize(raw));let bd=1e9;for(const a of e.accept){const d=lev(skel(romanize(a)),sk);if(d<bd){bd=d;hit=a}}
        if(bd===0){ok=true;almost=isTa}else if(bd<=Math.max(1,Math.floor(sk.length/12))){ok=true;almost=true}}
      more={hit:ok?hit:null,latin:!isTa};
    }
  }
  SES.result=Object.assign({ok,almost,given},more);SES.phase='fb';
  ok?SFX.ok():SFX.bad();
  record(e,ok);
  renderPlayer();
}
// for the method's own graded screens (word cards, recitation): they decide right or wrong themselves
function gradeCustom(ok,go){
  const e=SES.queue[SES.i];if(SES.phase!=='ask')return;
  SES.result={ok,given:''};SES.phase='fb';ok?SFX.ok():SFX.bad();record(e,ok);
  if(go)advance();else renderPlayer();
}
function record(e,ok){
  const first=!e.retry;
  if(e.kn&&!e.noSeen){const kk=e.key||e.t+':'+(e.prompt||'');SES.kmap[e.kn]=SES.kmap[e.kn]||{};
    if(first)SES.kmap[e.kn][kk]=ok;else if(ok&&!e.review)SES.kmap[e.kn][kk]=true;
    SES.kseen[e.kn]=Object.values(SES.kmap[e.kn]).every(Boolean)}
  if(first){
    if(ok)SES.ok++;else{SES.bad++;SES.missed.push(e)}
    if(e.key&&SES.kind!=='audit')noteMiss(e.key,ok);
    if(e.wid)wdReview(e.wid,ok);
  }else if(ok)SES.redeemed++;
  SES.doneN++;
  if(ok||e.noRetry||SES.kind==='audit')return;
  if((e.tries||0)<2){
    // A short review can have no mark at all. Its summary commits the run,
    // so put retries before that screen even when there's just one question.
    const tIdx=SES.queue.findIndex((x,j)=>j>SES.i&&(x.t==='mark'||x.t==='summary')),end=tIdx<0?SES.queue.length:tIdx;
    SES.queue.splice(Math.min(SES.i+4,end),0,Object.assign({},e,{retry:true,tries:(e.tries||0)+1}));SES.total++;
  }
}
function advance(){
  const e=SES.queue[SES.i];
  if(explCtl){explCtl.abort();explCtl=null}SES.expl=null;
  const S=e&&SCREENS[e.t];
  if(S&&S.onContinue)S.onContinue(e);
  leaveScreen();
  if(e&&((S&&!S.graded)||e.t==='match'))SES.doneN++;
  if(e&&e.t==='match'){SES.m.missed?SES.bad++:SES.ok++}
  SES.i++;
  if(typeof sitHook==='function'&&sitHook())return;
  if(SES.i>=SES.queue.length)return closePlayer();
  showEx();
}
function skipListening(){
  prefs.noListenUntil=Date.now()+15*60e3;savePrefs();
  const keep=SES.queue.filter((x,j)=>j<=SES.i?j<SES.i||!x.audioOnly:!x.audioOnly),removed=SES.queue.length-keep.length;
  SES.queue=keep;SES.total=Math.max(SES.doneN,SES.total-removed);
  if(SES.i>=SES.queue.length)return closePlayer();
  showEx();
}

/* ---------- rendering ---------- */
function mdHTML(text){return esc(text).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').split(/\n{2,}/).map(b=>{const L=b.split('\n');return L.every(l=>/^\s*([-*•]|\d+\.)\s+/.test(l))?'<ul>'+L.map(l=>'<li>'+l.replace(/^\s*([-*•]|\d+\.)\s+/,'')+'</li>').join('')+'</ul>':'<p>'+L.join('<br>')+'</p>'}).join('')}
const trLine=(s,cls)=>prefs.tr==='off'?'':`<p class="tr ${cls||'ex-tr'}">${esc(tr(s))}</p>`;
function srcHTML(e){
  let h='';
  if(e.audioOnly)h+=speech?`<div class="ex-audio"><button type="button" class="aud big" data-say="${esc(e.audio)}" aria-label="Play again">${ICON.spk}</button><button type="button" class="aud slow" data-say="${esc(e.audio)}" data-slow="1">Slower</button></div>`:`<div class="ex-big"><span class="ex-big-ta" lang="ta">${esc(e.audio)}</span></div><p class="muted small center">No Tamil voice on this device, so read it instead.</p>`;
  else if(e.big)h+=`<div class="ex-big">${e.audio?`<button type="button" class="aud" data-say="${esc(e.audio)}" aria-label="Hear it">${ICON.spk}</button>`:''}<span class="ex-big-ta" lang="ta">${esc(e.big)}</span></div>${e.noTr?'':trLine(e.big,'ex-tr center')}`;
  if(e.kural)h+=`<p class="q-kural" lang="ta">${e.kural}</p>${e.kuralEn&&!prefs.taOnly?`<p class="muted small center">“${esc(e.kuralEn)}”</p>`:''}`;
  if(e.quote)h+=`<p class="ex-quote">“${esc(e.quote)}”</p>`;
  if(e.cue)h+=`<p class="ex-cue">${e.cue}</p>`;
  return h;
}
function optsHTML(e){
  const fb=SES.phase==='fb',short=e.opts.every(o=>!o.sub&&String(o.label).length<=(o.lang==='ta'?3:8));
  return `<div class="ex-opts${short?' grid':''}" role="radiogroup" aria-label="Choices">${e.opts.map((o,i)=>{
    let st='';if(fb){if(i===e.ans)st=' right';else if(i===SES.sel)st=' wrong'}else if(SES.sel===i)st=' sel';
    return `<button type="button" class="ex-opt${st}" data-pl="opt" data-i="${i}" role="radio" tabindex="${(SES.sel??0)===i?0:-1}" aria-checked="${SES.sel===i}"${fb?' disabled':''}><span class="k" aria-hidden="true">${i+1}</span><span class="ot"><span class="ol"${o.lang?` lang="${o.lang}"`:''}>${esc(o.label)}</span>${o.sub&&prefs.tr!=='off'?`<span class="os">${esc(o.sub)}</span>`:''}</span></button>`}).join('')}</div>`;
}
function tileHTML(e,ti,kind,pos,ghost){
  const t=e.tiles[ti],isTa=e.lang==='ta';
  return `<button type="button" class="tile${ghost?' ghost':''}" ${ghost?'disabled tabindex="-1" aria-hidden="true"':`data-pl="${kind}" data-i="${pos}"`}${isTa?' lang="ta"':''}${SES.phase==='fb'&&!ghost?' disabled':''}><span>${esc(t)}</span>${isTa&&prefs.tr!=='off'?`<small>${esc(tr(t))}</small>`:''}</button>`;
}
function buildHTML(e){
  const used=new Set(SES.built);
  return `<div class="ans-line${SES.phase==='fb'?(SES.result.ok?' is-ok':' is-bad'):''}" aria-label="Your answer">${SES.built.map((ti,j)=>tileHTML(e,ti,'slot',j)).join('')||'<span class="ans-ph">Tap the feet below in order</span>'}</div>
  <div class="bank">${e.tiles.map((t,i)=>tileHTML(e,i,'tile',i,used.has(i))).join('')}</div>`;
}
function matchHTML(e){
  const M=SES.m,col=(order,side)=>order.map(pi=>{
    const it=e.pairs[pi][side],done=M.done.has(pi),sel=side===0?M.sl===pi:M.sr===pi,flash=M.flash&&M.flash[side]===pi;
    return `<button type="button" class="mt${done?' done':''}${sel?' sel':''}${flash?' flash':''}" data-pl="m" data-side="${side}" data-i="${pi}"${done?' disabled':''}${it.lang?` lang="${it.lang}"`:''}><span>${esc(it.label)}</span>${it.lang==='ta'&&prefs.tr!=='off'?`<small>${esc(tr(it.label))}</small>`:''}</button>`}).join('');
  return `<div class="match"><div class="mcol">${col(M.L,0)}</div><div class="mcol">${col(M.R,1)}</div></div>`;
}
function bodyHTML(e){
  const S=SCREENS[e.t];if(S)return S.body(e);
  let h=`<h2 class="ex-h">${e.t==='match'?'Match the pairs':e.prompt}</h2>`;
  if(e.t==='match')return h+matchHTML(e);
  h+=srcHTML(e);
  if(e.t==='pick')h+=optsHTML(e);
  else if(e.t==='build')h+=buildHTML(e);
  else if(e.t==='typeta')h+=`<label class="sr" for="plType">Your answer in Tamil</label><textarea id="plType" class="ex-type ta-type" rows="${e.sim?3:2}" placeholder="Tamil script or English letters" autocomplete="off" autocapitalize="off" spellcheck="false"${SES.phase==='fb'?' disabled':''}>${esc(SES.typed||'')}</textarea>${e.sim&&SES.phase==='ask'?dictBtn('plType'):''}<p class="type-help">Tamil script or English letters both work; it is checked by sound, so <em>karka</em> counts for <span lang="ta">கற்க</span>.</p>`;
  return h;
}
function answerHTML(e){
  if(e.t==='pick'){const o=e.opts[e.ans];return `<span${o.lang?` lang="${o.lang}"`:''}>${esc(o.label)}</span>${o.sub&&prefs.tr!=='off'?` <span class="tr">${esc(o.sub)}</span>`:''}`}
  if(e.lang==='ta')return `${ta(e.answerText)}${prefs.tr!=='off'?` <span class="tr">${esc(tr(e.answerText))}</span>`:''}`;
  return esc(e.answerText);
}
const footWrap=(cls,msg,btns)=>`<div class="pl-foot ${cls}"><div class="pl-foot-in"><div class="pl-fb" aria-live="polite">${msg}</div><div class="pl-acts">${btns}</div></div></div>`;
function footHTML(e){
  const S=SCREENS[e.t];
  if(S&&S.foot&&!(S.graded&&SES.phase==='fb'))return S.foot(e);
  if(e.t==='match'){const all=SES.m.done.size===e.pairs.length;return footWrap(all?'is-ok':'',all?`<div class="fb-h">${PRAISE[0][0]} <span>All matched</span></div>`:'',`<button type="button" class="btn big ${all?'ok':'primary'}" data-pl="continue"${all?'':' disabled'}>Continue</button>`)}
  if(SES.phase==='fb'){
    const r=SES.result;
    if(r.ok){
      const p=pick(PRAISE);let extra='';
      if(e.t==='typeta'&&e.sim)extra+=`<p>${r.almost?'Nearly all of it':'All of it'}: ${Math.round(100*r.score)}% of the sounds.</p><p class="fb-x">${ta(e.answerText)}</p>`;
      else if(e.t==='typeta'){const h=r.hit||e.answerText;if(r.almost)extra+=`<p>Close. The exact spelling is ${ta(h)}</p>`;else if(r.latin)extra+=`<p>In Tamil script: ${ta(h)}</p>`}
      if(e.explain&&!(e.t==='typeta'&&e.sim))extra+=`<p class="fb-x">${e.explain}</p>`;
      return footWrap('is-ok',`<div class="fb-h">${ICON.check} ${p[0]} <span>${p[1]}</span></div>${extra}`,`<button type="button" class="btn big ok" data-pl="continue">Continue</button>`);
    }
    const ex=aiOn()&&SES.kind!=='audit'&&!SES.expl&&['pick','build','typeta'].includes(e.t)?`<button type="button" class="btn ghost" data-pl="explain">Why?</button>`:'';
    const sc=e.t==='typeta'&&e.sim?`<p>You had ${Math.round(100*r.score)}% of the sounds. Read it once more, slowly:</p>`:'';
    return footWrap('is-bad',`<div class="fb-h">Look again${e.retry||SES.kind==='audit'?'':'. It comes back shortly'}:</div>${sc}<p class="fb-ans">${answerHTML(e)}</p>${e.explain&&!(e.t==='typeta'&&e.sim)?`<p class="fb-x">${e.explain}</p>`:''}`,`${ex}<button type="button" class="btn big bad" data-pl="continue">Got it</button>`);
  }
  const listen=e.audioOnly?`<button type="button" class="btn ghost" data-pl="skip">Can't listen now</button>`:'';
  return footWrap('','',`${listen}<button type="button" class="btn primary big" data-pl="check"${canCheck(e)?'':' disabled'}>Check</button>`);
}
function topHTML(){
  const top=typeof sitTop==='function'?sitTop():null;if(top)return top;
  const pct=Math.round(100*SES.doneN/Math.max(1,SES.total));
  return `<div class="pl-top"><div class="pl-top-in"><button type="button" class="pl-x" data-pl="quit" aria-label="Leave">${ICON.x}</button>
  <div class="pl-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div></div>`;
}
function renderPlayer(fresh=false){
  const el=$('#player');if(!el||!SES)return;
  // Background updates (e.g. a completed recording) can wait until the
  // learner dismisses the exit dialog. Keep the form under it intact.
  if(SES.confirm){SES.redraw=true;return}
  const e=SES.queue[SES.i];if(!e)return;
  const prev=!fresh&&el.contains(document.activeElement)?document.activeElement:null;
  const y=fresh?0:$('.pl-body',el)?.scrollTop||0;
  el.innerHTML=`${topHTML()}<div class="pl-body"><div class="pl-in${e.retry?' is-retry':''}${SCREENS[e.t]?' scr scr-'+e.t:''}">${e.retry?'<p class="ex-tag redo">Once more</p>':''}${bodyHTML(e)}${SES.expl?explHTML():''}</div></div>${footHTML(e)}`;
  updateSpeechControls(el);
  $('.pl-body',el).scrollTop=y;
  const control=matchingControl(el,prev);
  if(control&&!control.disabled){
    control.focus({preventScroll:true});
    if(prev.selectionStart!=null)control.setSelectionRange(prev.selectionStart,prev.selectionEnd);
    return;
  }
  const target=SES.phase==='fb'?$('.pl-fb',el):$('.pl-in h2',el)||$('.pl-in',el);
  target.tabIndex=-1;target.focus({preventScroll:true});
}
function toggleConfirm(show){
  const el=$('#player');
  if(show){
    accrueStop();stopSay();
    if(recState){stopRecording();renderPlayer()}
    if(dictFor&&dict){dictFor=null;dict.stop().catch(()=>{});renderDictBtns()}
    $('audio',el)?.pause();
    SES.exitFocus=document.activeElement;SES.confirm=true;
    for(const child of el.children)child.inert=true;
    el.insertAdjacentHTML('beforeend',confirmHTML());
    $('[data-pl="keep"]',el).focus();
  }else{
    $('.pl-modal',el).remove();
    for(const child of el.children)child.inert=false;
    SES.confirm=false;
    if(SES.cur&&!document.hidden)SES.cur.t0=Date.now();
    const prev=SES.exitFocus;SES.exitFocus=null;
    (el.contains(prev)?prev:$('[data-pl="quit"]',el)).focus({preventScroll:true});
    if(SES.redraw){SES.redraw=false;renderPlayer()}
  }
}
const confirmHTML=()=>`<div class="pl-modal" role="alertdialog" aria-modal="true" aria-labelledby="qtH"><div class="pl-modal-in"><h2 id="qtH">${SES.kind==='sitting'?'End the sitting now?':SES.kind==='audit'?'Leave the audit?':'Stop here?'}</h2><p class="muted">${SES.kind==='audit'?'Nothing from this audit is saved.':'What you have done so far is kept.'}</p><div class="pl-acts col"><button type="button" class="btn primary big" data-pl="keep">Keep going</button><button type="button" class="btn ghost" data-pl="leave">${SES.kind==='sitting'?'End it':'Leave'}</button></div></div></div>`;

/* ---------- interaction ---------- */
function tapMatch(side,pi){
  const M=SES.m,e=SES.queue[SES.i];
  if(side===0)M.sl=M.sl===pi?null:pi;else M.sr=M.sr===pi?null:pi;
  const p=e.pairs[pi][side];if(p.say&&prefs.auto&&canListen()&&speech==='browser')say(p.say);
  if(M.sl!=null&&M.sr!=null){
    if(M.sl===M.sr){M.done.add(M.sl);SFX.ok();M.sl=M.sr=null;M.flash=null}
    else{SFX.bad();M.missed=true;M.flash=[M.sl,M.sr];M.sl=M.sr=null;setTimeout(()=>{if(SES&&SES.m===M){M.flash=null;renderPlayer()}},500)}
  }else SFX.tap();
  renderPlayer();
}
function onPlayerClick(ev){
  if(!SES)return;
  const t=ev.target,sayB=t.closest('[data-say]');
  if(sayB){say(sayB.dataset.say,!!sayB.dataset.slow);if(!sayB.dataset.pl)return}
  const b=t.closest('[data-pl]');if(!b||b.disabled)return;
  const a=b.dataset.pl,i=+b.dataset.i,e=SES.queue[SES.i];
  if(a==='quit')return e.t==='summary'?closePlayer():toggleConfirm(true);
  if(a==='keep')return toggleConfirm(false);
  if(a==='leave'){if(SES.kind!=='audit')endRunApply();return closePlayer()}
  if(a==='close')return closePlayer();
  if(a==='dict')return startDict(b.dataset.for);
  if(a==='wander')return wander();
  if(a==='explain')return explain();
  const S=e&&SCREENS[e.t];
  if(S&&S.click&&S.click(a,b,e))return;
  if(a==='continue')return advance();
  if(SES.phase==='fb')return;
  if(a==='opt'){SES.sel=i;SFX.tap();const o=e.opts[i];if(o.lang==='ta'&&!e.audioOnly&&prefs.auto&&canListen()&&speech==='browser')say(o.label);renderPlayer();return}
  if(a==='tile'){SES.built.push(i);if(e.lang==='ta'&&prefs.auto&&canListen()&&speech==='browser')say(e.tiles[i]);SFX.tap();renderPlayer();return}
  if(a==='slot'){SES.built.splice(i,1);renderPlayer();return}
  if(a==='m')return tapMatch(+b.dataset.side,i);
  if(a==='check')return check();
  if(a==='skip')return skipListening();
}
function onPlayerInput(ev){
  if(!SES)return;
  const e=SES.queue[SES.i],S=e&&SCREENS[e.t];
  if(S&&S.input){S.input(ev,e);return}
  if(ev.target.id!=='plType')return;
  SES.typed=ev.target.value;
  const btn=$('#player [data-pl="check"]');if(btn)btn.disabled=!canCheck(e);
}
document.addEventListener('keydown',ev=>{
  if(!SES||$('#player').hidden||ev.isComposing)return;
  const e=SES.queue[SES.i];if(!e)return;
  const inText=ev.target.closest&&ev.target.closest('textarea,input');
  if(ev.key==='Escape'){ev.preventDefault();return e.t==='summary'?closePlayer():toggleConfirm(!SES.confirm)}
  if(ev.key==='Tab'){
    const root=SES.confirm?$('#player .pl-modal'):$('#player');
    const f=$$('button,input,textarea,[href],summary,audio[controls]',root).filter(x=>!x.disabled&&x.tabIndex>=0&&x.getClientRects().length);
    const first=f[0],last=f[f.length-1];
    if(ev.shiftKey&&ev.target===first){ev.preventDefault();last.focus()}
    else if(!ev.shiftKey&&ev.target===last){ev.preventDefault();first.focus()}
    return;
  }
  if(SES.confirm)return;
  if(ev.target.matches('audio,summary'))return;
  if(ev.target.id==='plType'&&ev.key==='Enter'&&!ev.ctrlKey&&!ev.metaKey)return;
  const S=SCREENS[e.t];
  if(ev.key==='Enter'&&!ev.shiftKey){
    if(ev.target.closest('button,a'))return;
    if(S){if(inText&&ev.target.tagName==='TEXTAREA')return;if(S.enter){ev.preventDefault();S.enter(e)}return}
    ev.preventDefault();
    if(SES.phase==='fb'||(e.t==='match'&&SES.m.done.size===e.pairs.length))return advance();
    return check();
  }
  if(inText||SES.phase!=='ask'||S||ev.altKey||ev.ctrlKey||ev.metaKey)return;
  if(ev.target.matches('[role="radio"]')&&['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(ev.key)){
    ev.preventDefault();
    const step=ev.key==='ArrowRight'||ev.key==='ArrowDown'?1:-1;
    const i=(+ev.target.dataset.i+step+e.opts.length)%e.opts.length;
    const next=$('#player [data-pl="opt"][data-i="'+i+'"]');
    next.focus();next.click();return;
  }
  if(/^[1-9]$/.test(ev.key)){
    const n=+ev.key-1;
    if(e.t==='pick'&&n<e.opts.length){SES.sel=n;SFX.tap();renderPlayer();if(ev.target.matches('[role="radio"]'))$('#player [aria-checked="true"]').focus()}
    else if(e.t==='build'){const free=e.tiles.map((_,j)=>j).filter(j=>!SES.built.includes(j));if(n<free.length){SES.built.push(free[n]);renderPlayer()}}
  }else if(ev.key==='Backspace'&&e.t==='build'&&SES.built.length){SES.built.pop();renderPlayer()}
});

/* ---------- Claude, only after you have answered: why the right answer is right ---------- */
let explCtl=null;
function explainPrompt(e,r){
  const strip=x=>String(x||'').replace(/<[^>]+>/g,'').trim(),correct=e.t==='pick'?e.opts[e.ans].label:e.answerText;
  const ctx=[e.big&&'Shown: '+e.big,e.kural&&'Kural with a gap: '+strip(e.kural),e.kuralEn&&'Meaning: '+e.kuralEn,e.quote&&'Quote: '+e.quote,e.audioOnly&&'The learner heard: '+e.audio].filter(Boolean).join('\n');
  return `You are a patient Tamil tutor helping a heritage speaker relearn Tamil through the Thirukkural. They have just answered a question and have already been shown the right answer.

Question: ${strip(e.prompt)}
${ctx}
Correct answer: ${correct}
Learner's answer: ${r.given}

In under 110 words, explain the reasoning that leads to the right answer, so they can see it for themselves next time, and end with one short question that makes them apply the rule. Write every Tamil word in Tamil script followed by a romanized reading in parentheses. Plain English, short paragraphs, no headings.`;
}
const explHTML=()=>{const x=SES.expl;return `<div class="expl" id="explBox" aria-live="polite"><p class="eyebrow">Why?</p><div class="expl-t">${x.err?`<p>${esc(x.err)}</p>`:x.text?mdHTML(x.text):'<p class="muted">Thinking…</p>'}</div></div>`};
async function explain(){
  const e=SES.queue[SES.i],r=SES.result;if(!aiOn()||!r)return;
  if(explCtl)explCtl.abort();
  const ctl=new AbortController(),S0=SES;explCtl=ctl;
  SES.expl={text:''};renderPlayer();
  const paint=t=>{if(ctl.signal.aborted||SES!==S0||!SES.expl)return;SES.expl.text=t;const b=$('#explBox .expl-t');if(b)b.innerHTML=mdHTML(t)};
  try{const res=await sample(explainPrompt(e,r),{signal:ctl.signal,onText:({text})=>paint(text)});paint(res.text)}
  catch(err){
    if(ctl.signal.aborted||SES!==S0||!SES.expl)return;const c=err&&err.code;
    if(c==='cancelled'){SES.expl=null;renderPlayer();return}
    if(['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'].includes(c)){sample=null;document.body.classList.remove('has-ask');SES.expl=null;renderPlayer();return}
    SES.expl={err:c==='rate_limited'?'Too many questions for now. Try again in a little while.':'The explanation did not come through. Try again later.'};renderPlayer();
  }finally{if(explCtl===ctl)explCtl=null}
}
