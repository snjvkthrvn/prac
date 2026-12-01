/* ───────────── the whole Kural: 1330 kurals in 133 chapters ─────────────
   Text and translations live in kural-data.js (KPAL, KIYAL, KCH, KT).
   The twenty kurals that have full lessons use their lesson text, so the two never disagree. */
const K_N=1330,K_CH=133,PAL_CH=[[1,38],[39,108],[109,133]];
let KROWS=null;const KC={};
function kuralAt(n){
  n=+n;if(!(n>=1&&n<=K_N&&n===Math.floor(n)))return null;
  if(KC[n])return KC[n];
  if(!KROWS)KROWS=KT.split('\n');
  const [a,b,p1,p2,pr]=KROWS[n-1].split('|'),L=BY_N[n]||null;
  const raw=L?L.lines.map(l=>l.slice()):[a.split(' '),b.split(' ')],lines=raw.map(l=>l.map(clean));
  return KC[n]={n,raw,lines,cirs:[...lines[0],...lines[1]],pope:[p1,p2],prose:pr,ch:Math.ceil(n/10),L};
}
function chapterAt(c){
  c=+c;if(!(c>=1&&c<=K_CH&&c===Math.floor(c)))return null;
  const [t,e]=KCH[c-1],iy=KIYAL.findIndex(x=>c>=x[3]&&c<=x[4]);
  return{c,ta:t,en:e,iy,pal:KIYAL[iy][0]};
}
const chKurals=c=>Array.from({length:10},(_,i)=>(c-1)*10+1+i);
const kText=K=>K.cirs.join(' ');
const kFirst=K=>K.lines[0].join(' ');
const kMean=K=>K.prose||K.pope.join(' ');
const kGuide=(K,sep)=>K.raw.map(l=>tr(l.join(' '))).join(sep||' / ');
const proseBy=n=>n<=630?'W. H. Drew, 1840':'John Lazarus, 1885';

/* ───────────── progress: state.kr = {n:{s,b,d,t}} ─────────────
   s 1 = read, 2 = learned (it then comes back for review: b is its strength 0–6, d when it is due). */
const krS=n=>{const o=state.kr[n];return o?o.s||0:0};
const lessonLearned=n=>!!BY_N[n]&&isDone(n);
const krRead=n=>krS(n)>=1||lessonLearned(n);
const krHeart=n=>krS(n)>=2||lessonLearned(n);
const chRead=c=>chKurals(c).filter(krRead).length;
const chHeart=c=>chKurals(c).filter(krHeart).length;
function countK(f,a,b){let k=0;for(let n=a||1;n<=(b||K_N);n++)if(f(n))k++;return k}
const kuralsRead=()=>countK(krRead);
const kuralsHeart=()=>countK(krHeart);
const palRead=p=>countK(krRead,(PAL_CH[p][0]-1)*10+1,PAL_CH[p][1]*10);
const chaptersRead=()=>{let k=0;for(let c=1;c<=K_CH;c++)if(chRead(c)===10)k++;return k};
function setRead(n,on){
  const o=state.kr[n]||{};
  if(on){if((o.s||0)>=1)return false;state.kr[n]=Object.assign({},o,{s:1,t:Date.now()});return true}
  if((o.s||0)!==1)return false;
  state.kr[n]={s:0,t:Date.now()};return true;
}
// after a round of recall questions on a kural: right every time → learned, and its review moves further out
function krSee(n,ok){
  const now=Date.now(),o=state.kr[n]||{},was=krHeart(n);let b=was?(o.b||0):0;
  if(ok){b=Math.min(6,b+1);state.kr[n]={s:2,b,d:now+STEPS[b]*DAY,t:now}}
  else state.kr[n]={s:was?2:1,b:Math.max(0,b-2),d:now,t:now};
}
function krDue(){const now=Date.now(),out=[];for(let n=1;n<=K_N;n++){if(!krHeart(n))continue;const o=state.kr[n];if(!o||!o.d||o.d<=now)out.push(n)}return out}
// where to carry on: the chapter of the kural read most recently, or the next one with something unread
function continueCh(){
  let best=0,c0=1;
  for(const k in state.kr){const o=state.kr[k];if(o&&o.s>=1&&(o.t||0)>best){best=o.t;c0=Math.ceil(k/10)}}
  for(let i=0;i<K_CH;i++){const c=(c0-1+i)%K_CH+1;if(chRead(c)<10)return c}
  return c0;
}
function kotdN(){const d=new Date(),day=Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()/DAY);return((day*7919)%K_N+K_N)%K_N+1}
// marking a kural read: 1 XP, and 5 more the first time a whole chapter is read
function toggleRead(n){
  const on=!krRead(n),fresh=!state.kr[n];
  if(!setRead(n,on))return;
  let msg='';
  if(on){
    if(fresh)addXP(1);const c=Math.ceil(n/10);
    if(chRead(c)===10&&!nodeDone('chr'+c)){markNode('chr'+c,true);addXP(5);msg=`Chapter ${c} read! +5 XP`}
  }
  persist();
  const got=checkAch({});
  if(got.length)msg=`Achievement unlocked: ${got.map(a=>a.en).join(', ')}`;
  if(msg)toast(msg);
  refreshTop();
}
function readChapter(c){
  let any=0,fresh=0;chKurals(c).forEach(n=>{const f=!state.kr[n];if(setRead(n,true)){any++;if(f)fresh++}});
  if(!any)return;
  addXP(fresh);let msg=`${any} kural${any>1?'s':''} marked read`;
  if(!nodeDone('chr'+c)){markNode('chr'+c,true);addXP(5);msg=`Chapter ${c} read! +${fresh+5} XP`}
  persist();const got=checkAch({});
  toast(got.length?`Achievement unlocked: ${got.map(a=>a.en).join(', ')}`:msg);
  refreshTop();
}

/* ───────────── practice: exercises built from any kural ───────────── */
const kOthers=K=>shuffle(chKurals(K.ch).filter(x=>x!==K.n).map(kuralAt));
const kOpt=x=>({label:x,lang:'ta',sub:tr(x)});
function exKIntro(K){return{t:'kintro',K}}
function exKWhich(K){
  const o=optsFrom(K,kOthers(K),kFirst);
  return{t:'pick',prompt:'Which kural says this?',quote:kMean(K),opts:o.map(x=>({label:kFirst(x),lang:'ta',sub:tr(x.raw[0].join(' '))})),ans:o.indexOf(K),
    explain:`Kural ${K.n} in full: ${ta(kText(K))}`,key:'kq:w:'+K.n,kn:K.n};
}
function exKComplete(K){
  const c=Math.floor(Math.random()*7),right=K.cirs[c],o=optsFrom(right,shuffle(kOthers(K).flatMap(x=>x.cirs)),x=>x);
  let k=0;
  const html=K.lines.map(l=>l.map(()=>{const i=k++;return i===c?'<span class="blank" aria-label="missing foot"></span>':esc(K.cirs[i])}).join(' ')).join('<br>');
  return{t:'pick',prompt:`Which foot completes Kural ${K.n}?`,kural:html,kuralEn:kMean(K),opts:o.map(kOpt),ans:o.indexOf(right),
    explain:`The whole kural: ${ta(kText(K))}`,key:'kq:c:'+K.n,kn:K.n};
}
function exKOrder(K,whole){
  const ans=whole?K.cirs.slice():K.lines[1].slice(),others=extraTiles(ans,shuffle(kOthers(K).flatMap(x=>x.cirs)),2,false);
  return{t:'build',prompt:whole?`Put Kural ${K.n} back together`:`Finish Kural ${K.n}: put its second line in order`,
    kural:whole?null:`${esc(K.lines[0].join(' '))}<br><span class="blank wide" aria-label="second line">&nbsp;</span>`,quote:whole?kMean(K):'',
    lang:'ta',tiles:shuffle([...ans,...others]),answers:[ans],answerText:ans.join(' '),explain:`Kural ${K.n}: ${ta(K.lines[0].join(' '))} / ${ta(K.lines[1].join(' '))}`,
    key:'kq:'+(whole?'O':'o')+':'+K.n,kn:K.n};
}
function exKListen(K){
  const o=optsFrom(K,kOthers(K),kFirst);
  return{t:'pick',prompt:'Tap the kural you hear',audioOnly:true,audio:kText(K),noTr:true,opts:o.map(x=>({label:kFirst(x),lang:'ta'})),ans:o.indexOf(K),explain:`That was Kural ${K.n}.`,kn:K.n};
}
function exFromKq(ty,n){
  const K=kuralAt(n);if(!K)return null;
  return ty==='w'?exKWhich(K):ty==='c'?exKComplete(K):ty==='O'?exKOrder(K,true):ty==='o'?exKOrder(K,false):null;
}
// a chapter session: up to four kurals, new ones first; each new kural is met before it is asked about
function chapterEx(c){
  const ns=chKurals(c),focus=ns.filter(n=>!krHeart(n)).slice(0,4);
  if(focus.length<4)focus.push(...shuffle(ns.filter(n=>!focus.includes(n))).slice(0,4-focus.length));
  const first=[],rest=[];
  focus.forEach(n=>{
    const K=kuralAt(n);
    if(!krRead(n)){first.push(exKIntro(K),exKWhich(K));rest.push(exKComplete(K),exKOrder(K,false))}
    else if(!krHeart(n)){first.push(exKWhich(K));rest.push(exKComplete(K),exKOrder(K,true))}
    else rest.push(exKComplete(K),exKOrder(K,true));
  });
  const ex=[...first,...shuffle(rest)];
  if(canListen())ex.push(exKListen(kuralAt(pick(focus))));
  return{ex,focus};
}
function startChapter(c){
  const {ex,focus}=chapterEx(c);
  startSession({kind:'chapter',node:'ch'+c,ex,xp:10,endTa:'அதிகாரப் பயிற்சி',retryCfg:()=>startChapter(c),onDone:(R,res)=>{
    let learned=0;
    focus.forEach(n=>{const seen=(R.kseen||{})[n];setRead(n,true);if(seen===true){if(!krHeart(n))learned++;krSee(n,true)}else if(seen===false)krSee(n,false)});
    if(chRead(c)===10&&!nodeDone('chr'+c))markNode('chr'+c,true);
    markNode('ch'+c,true,{best:Math.max(res.acc,bestOf('ch'+c))});
    R.endTitle=learned?`${learned} kural${learned>1?'s':''} learned`:'Chapter practised!';
  }});
}
// spaced review of learned kurals
function krReviewEx(pool){
  const due=krDue();let ns=pool||due;
  if(!pool&&ns.length<4){const all=[];for(let n=1;n<=K_N;n++)if(krHeart(n)&&!ns.includes(n))all.push(n);ns=ns.concat(all.sort((a,b)=>((state.kr[a]||{}).b||0)-((state.kr[b]||{}).b||0)))}
  const ex=[];shuffle(ns.slice(0,8)).slice(0,5).forEach(n=>{const K=kuralAt(n);ex.push(exKComplete(K),exKOrder(K,true))});
  return shuffle(ex);
}

/* ───────────── search: by number, Tamil, a reading in English letters, or English ───────────── */
let KIDX=null,libQ='',libPal=null,libT=null;
const deacc=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z]/g,'');
const taKey=s=>String(s).replace(/[^஀-௿]/g,'');
function kIndex(){
  if(KIDX)return KIDX;
  KIDX=[];
  for(let n=1;n<=K_N;n++){
    const K=kuralAt(n),t=K.raw.map(l=>l.join(' ')).join(' ');
    KIDX.push({n,ta:taKey(K.cirs.join('')),en:(K.pope.join(' ')+' '+K.prose).toLowerCase(),lat:deacc(trWith(spokenWord,t))+' '+deacc(trWith(isoWord,t))});
  }
  return KIDX;
}
function libSearch(q){
  q=q.trim();const out={chs:[],ks:[]};if(!q)return out;
  if(/^\d+$/.test(q)){const n=+q;if(n>=1&&n<=K_N)out.ks.push(n);if(n>=1&&n<=K_CH)out.chs.push(n);return out}
  const I=kIndex();
  if(/[஀-௿]/.test(q)){
    const k=taKey(q);if(!k)return out;
    for(let c=1;c<=K_CH;c++)if(taKey(KCH[c-1][0]).includes(k))out.chs.push(c);
    I.forEach(x=>{if(x.ta.includes(k))out.ks.push(x.n)});
    return out;
  }
  const words=q.toLowerCase().split(/[^a-z']+/).filter(w=>w.length>1);
  const lat=deacc(q);
  for(let c=1;c<=K_CH;c++){const e=KCH[c-1][1].toLowerCase();if(words.length&&words.every(w=>e.includes(w)))out.chs.push(c)}
  I.forEach(x=>{
    const inEn=words.length&&words.every(w=>new RegExp('\\b'+w.replace(/[^a-z']/g,'')).test(x.en));
    if(inEn||(lat.length>=4&&x.lat.includes(lat)))out.ks.push(x.n);
  });
  return out;
}
function markEn(s,q){
  const words=q.toLowerCase().split(/[^a-z']+/).filter(w=>w.length>1);
  let h=esc(s);
  words.forEach(w=>{h=h.replace(new RegExp('\\b('+w.replace(/[^a-z']/g,'')+'[a-z]*)','gi'),'<mark>$1</mark>')});
  return h;
}
function resultsHTML(q){
  const r=libSearch(q),max=40;
  if(!r.chs.length&&!r.ks.length)return `<p class="muted lib-none">Nothing matches “${esc(q)}”. Try a kural number, a Tamil word, or an English word such as <em>learning</em>.</p>`;
  const isEn=!/[஀-௿\d]/.test(q);
  return `${r.chs.length?`<h2 class="lib-rh">Chapters</h2><div class="chs">${r.chs.slice(0,12).map(chCard).join('')}</div>`:''}
    ${r.ks.length?`<h2 class="lib-rh">Kurals <span class="muted small tnum">${r.ks.length>max?`first ${max} of ${r.ks.length}`:r.ks.length}</span></h2>
    <div class="kres-list">${r.ks.slice(0,max).map(n=>{const K=kuralAt(n),C=chapterAt(K.ch);
      let en=esc(K.pope[0]+' '+K.pope[1]);
      if(isEn){const p=K.pope.join(' '),pl=p.toLowerCase(),qw=q.toLowerCase().split(/[^a-z']+/).filter(w=>w.length>1);en=!K.prose||(qw.length&&qw.every(w=>pl.includes(w)))?markEn(p,q):markEn(K.prose,q)}
      return `<a class="kres" href="#kural-${n}"><span class="kres-n tnum">${n}</span><span class="kres-t"><span class="kres-ta" lang="ta">${esc(K.lines[0].join(' '))}<br>${esc(K.lines[1].join(' '))}</span><span class="kres-en">${en}</span><span class="kres-ch muted small">Chapter ${K.ch} · <span lang="ta">${esc(C.ta)}</span></span></span>${krHeart(n)?`<span class="kres-st h" title="Learned">${ICON.star}</span>`:krRead(n)?`<span class="kres-st" title="Read">${CHECK}</span>`:''}</a>`}).join('')}</div>`:''}`;
}
function runLibSearch(){
  const q=($('#libQ')||{}).value||'';libQ=q;
  const res=$('#libRes'),br=$('#libBrowse');if(!res||!br)return;
  if(!q.trim()){res.innerHTML='';res.hidden=true;br.hidden=false;return}
  res.innerHTML=resultsHTML(q);res.hidden=false;br.hidden=true;
}

/* ───────────── pages ───────────── */
function pipsHTML(c){
  const r=chRead(c),h=chHeart(c);
  return `<span class="pips" role="img" aria-label="${r} of 10 read, ${h} learned">${chKurals(c).map(n=>`<i class="${krHeart(n)?'h':krRead(n)?'r':''}"></i>`).join('')}</span>`;
}
function chCard(c){
  const C=chapterAt(c),r=chRead(c);
  return `<a class="chc${r===10?' done':''}" href="#ch-${c}"><span class="chc-n tnum">${c}</span><span class="chc-t"><span class="chc-ta" lang="ta">${esc(C.ta)}</span><span class="chc-en">${esc(C.en)}</span></span>${pipsHTML(c)}</a>`;
}
function kotdHTML(cls){
  const K=kuralAt(kotdN()),C=chapterAt(K.ch);
  return `<section class="kotd${cls?' '+cls:''}" aria-label="Kural of the day"><div class="kotd-h"><p class="eyebrow">${ta('இன்றைய குறள்')} · Kural of the day</p><span class="kotd-n" lang="ta" title="Kural ${K.n} in Tamil numerals">${taNum(K.n)}</span></div>
    <p class="kotd-k" lang="ta">${K.lines.map(l=>esc(l.join(' '))).join('<br>')}</p>${prefs.tr==='off'?'':`<p class="tr small">${esc(kGuide(K))}</p>`}
    <p class="kotd-en">${esc(K.pope[0])}<br>${esc(K.pope[1])}</p>
    <p class="muted small kotd-src">Kural ${K.n} · Chapter ${K.ch}, <span lang="ta">${esc(C.ta)}</span>: ${esc(C.en)}</p>
    <div class="actions"><a class="btn small" href="#kural-${K.n}">Open it</a>${K.L?`<a class="btn small" href="#k${K.n}">Full lesson</a>`:''}<button type="button" class="btn small ghost spk" data-say="${esc(kText(K))}">${ICON.spk} Listen</button></div></section>`;
}
function kuralStrip(){
  const r=kuralsRead(),c=continueCh(),C=chapterAt(c);
  return `<a class="kstrip" href="#ch-${c}"><span class="ks-ic">${ICON.leaf}</span><span class="ks-t"><b>The whole Thirukkural</b><span class="muted small">${r?`${r} of 1,330 read. Continue with chapter ${c}, `:'All 133 chapters, ten kurals each. Start with chapter 1, '}<span lang="ta">${esc(C.ta)}</span>.</span></span><span class="ks-go" aria-hidden="true">→</span></a>`;
}
function renderKural(){
  if(libPal==null)libPal=prefs.libPal||0;
  const read=kuralsRead(),heart=kuralsHeart(),chs=chaptersRead(),due=krDue().length,c=continueCh(),C=chapterAt(c);
  const palBtn=(p,i)=>{const n=(PAL_CH[i][1]-PAL_CH[i][0]+1)*10,r=palRead(i);
    return `<button type="button" class="palb" data-pal="${i}" aria-pressed="${libPal===i}"><span class="palb-ta" lang="ta">${esc(p[0])}</span><span class="palb-en">${esc(p[1])} · ${PAL_CH[i][1]-PAL_CH[i][0]+1} chapters</span><span class="palb-bar"><i style="width:${(100*r/n).toFixed(1)}%"></i></span><span class="palb-n muted tnum">${r} / ${n}</span></button>`};
  app.innerHTML=`
  <header class="l-head"><p class="eyebrow">${ta('திருக்குறள்')} · The Kural</p><h1>All 1,330 kurals</h1>
    <p class="lede">Read the whole Thirukkural, chapter by chapter, ten couplets at a time. Every kural has a reading guide, audio, G. U. Pope's verse translation and a plain prose one. Practise a chapter to learn its kurals; learned kurals come back for review.</p></header>
  <div class="stats lib-stats">
    <div class="stat"><span class="num tnum">${read}<small>/1330</small></span><span class="lab">kurals read</span></div>
    <div class="stat"><span class="num tnum">${heart}</span><span class="lab">learned</span></div>
    <div class="stat"><span class="num tnum">${chs}<small>/133</small></span><span class="lab">chapters read</span></div>
  </div>
  <form class="lib-search" id="libSearch" role="search"><span class="ls-ic">${ICON.search}</span><label class="sr" for="libQ">Search the Kural</label><input id="libQ" type="search" placeholder="Search: 391, கல்வி, karka, or learning" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(libQ)}"></form>
  <div id="libRes" class="lib-res" aria-live="polite" hidden></div>
  <div id="libBrowse">
    <div class="lib-row">
      <a class="kstrip" href="#ch-${c}"><span class="ks-ic">${ICON.book}</span><span class="ks-t"><b>${read?'Continue reading':'Start reading'}</b><span class="muted small">Chapter ${c} · <span lang="ta">${esc(C.ta)}</span> · ${chRead(c)} of 10 read</span></span><span class="ks-go" aria-hidden="true">→</span></a>
      ${heart?`<button type="button" class="kstrip" data-prac="recall"><span class="ks-ic">${ICON.redo}</span><span class="ks-t"><b>Review learned kurals</b><span class="muted small">${due?`${due} due now`:'Nothing due; review anyway'}</span></span><span class="ks-go" aria-hidden="true">→</span></button>`:''}
    </div>
    ${kotdHTML('lib-kotd')}
    <section class="sec lib-parts" aria-labelledby="palH"><h2 id="palH" class="sr">The three books</h2>
      <div class="palbs" role="group" aria-label="Book">${KPAL.map(palBtn).join('')}</div>
      <p class="pip-key small muted" aria-hidden="true">Each bar is one kural:<i class="r"></i>read<i class="h"></i>learned</p>
      ${KIYAL.map((I,ii)=>I[0]!==libPal?'':`<section class="iyal"><div class="iyal-h"><h3><span lang="ta">${esc(I[1])}</span> · ${esc(I[2])}</h3><span class="muted small tnum">${I[3]===I[4]?`Chapter ${I[3]}`:`Chapters ${I[3]}–${I[4]}`}</span></div>
        <div class="chs">${Array.from({length:I[4]-I[3]+1},(_,j)=>chCard(I[3]+j)).join('')}</div></section>`).join('')}
    </section>
  </div>
  <p class="credit muted small">Tamil text: the standard edition, from the open <a href="https://github.com/tk120404/thirukkural" target="_blank" rel="noopener">tk120404/thirukkural</a> data set (Apache License 2.0), with a few encoding faults repaired. English verse: G. U. Pope (1886). English prose: W. H. Drew (1840) and John Lazarus (1885). Both translations are in the public domain.</p>`;
  if(libQ.trim())runLibSearch();
}
function kCard(K){
  const rd=krRead(K.n),hr=krHeart(K.n);
  return `<article class="kcard${rd?' read':''}" id="kc-${K.n}" aria-labelledby="kcn-${K.n}">
    <div class="kcard-top"><a class="kcard-n" id="kcn-${K.n}" href="#kural-${K.n}">Kural ${K.n}</a><span class="kcard-tn" lang="ta" aria-hidden="true">${taNum(K.n)}</span>${hr?`<span class="kst h">${ICON.star}<span>Learned</span></span>`:rd?`<span class="kst">${CHECK}<span>Read</span></span>`:''}</div>
    <p class="kcard-ta" lang="ta">${K.lines.map(l=>esc(l.join(' '))).join('<br>')}</p>
    ${prefs.tr==='off'?'':`<p class="tr kcard-tr">${K.raw.map(l=>esc(tr(l.join(' ')))).join('<br>')}</p>`}
    <p class="kcard-pope">${esc(K.pope[0])}<br>${esc(K.pope[1])}</p>
    ${K.prose?`<p class="kcard-prose">${esc(K.prose)}</p>`:''}
    <div class="kcard-acts"><button type="button" class="btn small spk" data-say="${esc(kText(K))}">${SPK} Listen</button>
      <button type="button" class="btn small" data-kread="${K.n}" aria-pressed="${rd}"${hr?' disabled':''}>${rd?`${CHECK} Read`:'Mark as read'}</button>
      <a class="btn small ghost" href="#kural-${K.n}">More</a>${K.L?`<a class="btn small ghost" href="#k${K.n}">Full lesson</a>`:''}</div>
  </article>`;
}
function renderChapter(c){
  const C=chapterAt(c),P=KPAL[C.pal],I=KIYAL[C.iy],r=chRead(c),h=chHeart(c),b=bestOf('ch'+c);
  app.innerHTML=`
  <nav class="crumbs"><a href="#kural">← The Kural</a><span class="muted"><span lang="ta">${esc(P[0])}</span> · ${esc(I[2])}</span></nav>
  <header class="l-head ch-head"><p class="eyebrow">${ta('அதிகாரம் '+c)} · Chapter ${c} of 133</p>
    <h1 class="ch-ta" lang="ta">${esc(C.ta)}</h1>${prefs.tr==='off'?'':`<p class="tr ch-tr">${esc(tr(C.ta))}</p>`}<p class="lede ch-en">${esc(C.en)}</p>
    <div class="psec-prog ch-prog"><div class="psec-bar"><i style="width:${r*10}%"></i></div><span class="muted small tnum">${r} of 10 read · ${h} learned</span></div>
    <div class="actions"><button type="button" class="btn primary" data-chprac="${c}">Practise this chapter<span class="xp-tag">+10 XP</span></button>${b?`<span class="muted small">Best so far: ${b}%</span>`:''}</div>
    <div class="toolbar">${segHTML()}</div></header>
  <div class="kcards">${chKurals(c).map(n=>kCard(kuralAt(n))).join('')}</div>
  ${r<10?`<div class="actions ch-all"><button type="button" class="btn" data-chread="${c}">${CHECK} Mark all ten as read</button></div>`:''}
  <nav class="pager" aria-label="Previous and next chapter">${c>1?`<a href="#ch-${c-1}"><small>← Chapter ${c-1}</small><span lang="ta">${esc(KCH[c-2][0])}</span></a>`:''}${c<K_CH?`<a class="next" href="#ch-${c+1}"><small>Chapter ${c+1} →</small><span lang="ta">${esc(KCH[c][0])}</span></a>`:''}</nav>`;
}
function kStatusHTML(K){
  const rd=krRead(K.n),hr=krHeart(K.n),o=state.kr[K.n];
  if(hr)return `<span class="kst h">${ICON.star}<span>Learned</span></span><span class="small">${o&&o.d?(o.d<=Date.now()?'Due for review now.':`Next review ${new Date(o.d).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}.`):'It comes back in Kural review.'}</span>`;
  return `<button type="button" class="btn small" data-kread="${K.n}" aria-pressed="${rd}">${rd?`${CHECK} Read`:'Mark as read'}</button><span class="small">${rd?'Practise the chapter to learn it.':'Read it, then practise the chapter to learn it.'}</span>`;
}
function renderKuralPage(K){
  const C=chapterAt(K.ch),P=KPAL[C.pal],I=KIYAL[C.iy];
  const cirs=K.lines.map((line,li)=>`<div class="k-line">${line.map((c,j)=>`<button type="button" class="cir" data-say="${esc(c)}"><span class="cir-ta" lang="ta">${esc(c)}</span><span class="cir-tr tr">${esc(tr(K.raw[li][j]))}</span></button>`).join('')}</div>`).join('');
  const cached=brkCached(K.n);
  app.innerHTML=`
  <nav class="crumbs"><a href="#ch-${K.ch}">← Chapter ${K.ch}</a><a href="#kural" class="muted">All chapters</a></nav>
  <header class="l-head"><p class="eyebrow">${ta(P[0])} · ${ta(I[1])} · ${ta('அதிகாரம் '+K.ch)}</p><h1>Kural ${K.n}</h1>
    <p class="muted">Chapter ${K.ch}: <span lang="ta">${esc(C.ta)}</span>, ${esc(C.en)}</p></header>
  <div class="leaf"><span class="folio" title="Kural ${K.n} in Tamil numerals">${taNum(K.n)}<small>${K.n}</small></span>${cirs}</div>
  <p class="meter">Tap a foot (${ta('சீர்')}) to hear it on its own.</p>
  <div class="toolbar"><button type="button" class="btn spk" data-say="${esc(kText(K))}">${SPK} Listen</button><button type="button" class="btn spk" data-say="${esc(kText(K))}" data-slow="1">Slowly</button><span class="grow"></span>${segHTML()}</div>
  ${K.L?`<a class="kstrip lesson-link" href="#k${K.n}"><span class="ks-ic">${ICON.leaf}</span><span class="ks-t"><b>This kural has a full lesson</b><span class="muted small">Word by word, its grammar, today's Tamil, and practice: ${esc(K.L.theme.toLowerCase())}.</span></span><span class="ks-go" aria-hidden="true">→</span></a>`:''}
  <section class="sec"><p class="eyebrow">${ta('பொருள்')} · Meaning</p><h2>In English</h2>
    <figure class="kpope"><blockquote><p>${esc(K.pope[0])}<br>${esc(K.pope[1])}</p></blockquote><figcaption>Verse translation by G. U. Pope, 1886</figcaption></figure>
    ${K.prose?`<figure class="kprose"><blockquote><p>${esc(K.prose)}</p></blockquote><figcaption>Prose translation by ${proseBy(K.n)}</figcaption></figure>`:''}
  </section>
  <section class="sec ask-only"><p class="eyebrow">${ta('சொற்பொருள்')} · Word by word</p><h2>Break it down</h2>
    <p class="gram-b">Claude can split this kural into its words, gloss each one, and put the meaning into today's Tamil.</p>
    <div class="actions"><button type="button" class="btn${cached?'':' primary'}" data-brk="${K.n}">${cached?'Show it again':'Break it down with Claude'}</button><button type="button" class="btn small" id="brkStop" hidden>Stop</button></div>
    <div class="brk" id="brkOut" hidden></div>
  </section>
  <section class="sec"><p class="eyebrow">${ta('பயிற்சி')} · Practice</p><h2>Learn it</h2>
    <div class="done-box" id="kStatus">${kStatusHTML(K)}</div>
    <div class="actions" style="margin-top:12px"><button type="button" class="btn primary" data-chprac="${K.ch}">Practise chapter ${K.ch}<span class="xp-tag">+10 XP</span></button><a class="btn" href="#ch-${K.ch}">Read the chapter</a></div>
  </section>
  <section class="sec ask">
    <p class="eyebrow">${ta('கேள்')} · Ask</p>
    <h2>Ask Claude about this kural</h2>
    <div class="chips">${K_ASK.map(c=>`<button type="button" class="chip-btn" data-ask="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <form class="ask-row" id="askForm"><input id="askIn" type="text" autocomplete="off" placeholder="Your own question, in English or Tamil"><button class="btn primary" type="submit">Ask</button></form>
    <div class="answer" id="askOut" hidden></div>
    <div class="actions" style="margin-top:8px"><button type="button" class="btn small" id="askStop" hidden>Stop</button></div>
    <p class="ask-note">Answers use your own Claude account and can be wrong; check anything surprising against the translations above.</p>
  </section>
  <nav class="pager" aria-label="Previous and next kural">${K.n>1?`<a href="#kural-${K.n-1}"><small>← Kural ${K.n-1}</small><span lang="ta">${esc(kFirst(kuralAt(K.n-1)))}</span></a>`:''}${K.n<K_N?`<a class="next" href="#kural-${K.n+1}"><small>Kural ${K.n+1} →</small><span lang="ta">${esc(kFirst(kuralAt(K.n+1)))}</span></a>`:''}</nav>`;
  if(cached)paintBrk(cached,true);
}

/* ───────────── Claude: break a kural into words, and answer questions ───────────── */
const K_ASK=["What does this kural mean, in simple words?","How would I say this in everyday spoken Tamil?","Which of its words will I still hear today?","Give me three simple sentences that use words from this kural."];
function kAskPrompt(K,q){
  const C=chapterAt(K.ch);
  return `You are a patient Tamil tutor. The learner is a heritage speaker relearning Tamil through the Thirukkural. They can follow some Tamil but are rebuilding reading and grammar.

Answer their question about the kural below in under 220 words unless they ask for more. Write every Tamil word in Tamil script followed by a romanized reading in parentheses, for example கற்க (karka). Explain in plain English. When you give spoken or colloquial Tamil, say so. If commentators disagree about a reading, say so briefly. Use short paragraphs or a short list; no headings.

Kural ${K.n} (chapter ${K.ch}, ${C.ta} / ${C.en}):
${K.lines.map(l=>l.join(' ')).join('\n')}

English verse (G. U. Pope): ${K.pope.join(' ')}
${K.prose?`English prose (${proseBy(K.n)}): ${K.prose}`:''}

Learner's question: ${q}`;
}
function brkPrompt(K){
  return `You are a careful Tamil teacher helping a heritage speaker relearn Tamil through the Thirukkural.

Break down Kural ${K.n} word by word:
${K.lines.map(l=>l.join(' ')).join('\n')}

English verse (G. U. Pope): ${K.pope.join(' ')}
${K.prose?`English prose: ${K.prose}`:''}

Reply in exactly this plain-text format, with nothing before or after it and no markdown:
SPLIT: the kural with its sandhi undone (பதம் பிரித்தது), in Tamil script, words separated by spaces
WORD: <one word from SPLIT, in Tamil script> | <its meaning in a few English words> | <one short note on its form or grammar, or a related word still used today>
(write one WORD line for every word in SPLIT, in the same order)
TODAY: the meaning in simple modern Tamil, one or two sentences, in Tamil script
MEANING: the meaning in plain English, one or two sentences
NOTE: one sentence on the most useful grammar point in this kural

Keep every note under 20 words. If commentators read a word differently, say so in that word's note.`;
}
function parseBrk(text){
  const o={words:[]};
  String(text).split('\n').forEach(line=>{
    const m=/^\s*\**\s*(SPLIT|WORD|TODAY|MEANING|NOTE)\s*\**\s*:\s*(.*)$/i.exec(line);if(!m)return;
    const k=m[1].toUpperCase(),v=m[2].trim();
    if(k==='WORD'){const p=v.split('|').map(x=>x.trim());if(p[0]&&/[஀-௿]/.test(p[0]))o.words.push({ta:p[0],g:p[1]||'',n:p[2]||''})}
    else o[k.toLowerCase()]=v;
  });
  return o;
}
const BRK_LS='kural-vazhi:brk:';
function brkCached(n){try{const t=localStorage.getItem(BRK_LS+n);return t&&parseBrk(t).words.length?t:null}catch(e){return null}}
function paintBrk(text,done){
  const out=$('#brkOut');if(!out)return;
  const o=parseBrk(text);out.hidden=false;
  if(!o.words.length&&!o.split){out.innerHTML=done?mdHTML(text):'<p class="muted">Reading the kural…</p>';return}
  out.innerHTML=`${o.split?`<div class="split"><p class="split-ta" lang="ta">${esc(o.split)}</p>${prefs.tr==='off'?'':`<p class="tr" style="margin:0">${esc(tr(o.split))}</p>`}</div>`:''}
    <div class="bws">${o.words.map(w=>`<div class="bw"><div class="w-left"><span class="w-ta" lang="ta">${esc(w.ta)}</span>${prefs.tr==='off'?'':`<span class="w-tr tr">${esc(tr(w.ta))}</span>`}</div><div class="w-right"><p class="w-g">${esc(w.g)}</p>${w.n?`<p class="w-n">${taWrap(w.n)}</p>`:''}</div><button type="button" class="icon spk" data-say="${esc(w.ta)}" aria-label="Hear ${esc(w.ta)}">${SPK}</button></div>`).join('')}</div>
    ${o.today?`<div class="modern"><span class="label">In today's Tamil</span><p class="ta-prose" lang="ta">${esc(o.today)}</p>${prefs.tr==='off'?'':`<p class="tr small">${esc(tr(o.today))}</p>`}<button type="button" class="btn small spk" data-say="${esc(o.today)}">${SPK} Listen</button></div>`:''}
    ${o.meaning?`<p class="brk-mean"><span class="label">Meaning</span>${esc(o.meaning)}</p>`:''}
    ${o.note?`<p class="brk-note"><span class="label">Grammar</span>${taWrap(o.note)}</p>`:''}
    <p class="ask-note">${done?'Written by Claude for you. It can make mistakes, so compare it with the translations above.':'Claude is writing…'}</p>`;
}
let brkCtl=null;
async function breakDown(n){
  const K=kuralAt(n),stop=$('#brkStop');if(!K)return;
  const cached=brkCached(n);
  if(cached){paintBrk(cached,true);return}
  if(!sample){toast('Breakdowns need Claude, which is not available here.');return}
  if(brkCtl)brkCtl.abort();
  const ctl=new AbortController();brkCtl=ctl;
  paintBrk('',false);if(stop)stop.hidden=false;
  const live=()=>view==='kread'&&curK===K;
  try{
    const r=await sample(brkPrompt(K),{signal:ctl.signal,onText:({text})=>{if(live())paintBrk(text,false)}});
    if(parseBrk(r.text).words.length){try{localStorage.setItem(BRK_LS+n,r.text)}catch(e){}}
    if(live()){paintBrk(r.text,true);const b=$('[data-brk]');if(b){b.textContent='Show it again';b.classList.remove('primary')}}
  }catch(e){
    const code=e&&e.code,out=$('#brkOut');
    if(code==='cancelled'){if(live()&&e.text)paintBrk(e.text,true);else if(out&&live())out.hidden=true}
    else if(['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'].includes(code)){sample=null;document.body.classList.remove('has-ask');if(out)out.hidden=true}
    else if(out&&live())out.innerHTML=`<p>${code==='rate_limited'?'Too many requests for now. Try again in a little while.':'The breakdown did not come through. Try again.'}</p>`;
  }finally{if(brkCtl===ctl){brkCtl=null;const s=$('#brkStop');if(s)s.hidden=true}}
}

// the card that introduces a kural inside a practice session
function kintroHTML(e){
  const K=e.K,C=chapterAt(K.ch);
  return `<p class="ex-tag">New kural</p><div class="kintro">
    <p class="ki-ch muted small">Kural ${K.n} · Chapter ${K.ch}, <span lang="ta">${esc(C.ta)}</span></p>
    <button type="button" class="ki-ta" data-say="${esc(kText(K))}" lang="ta"><span>${K.lines.map(l=>esc(l.join(' '))).join('<br>')}</span><span class="aud-i">${ICON.spk}</span></button>
    ${prefs.tr==='off'?'':`<p class="tr ki-tr">${K.raw.map(l=>esc(tr(l.join(' ')))).join('<br>')}</p>`}
    <p class="ki-pope">${esc(K.pope[0])}<br>${esc(K.pope[1])}</p>
    ${K.prose?`<p class="ki-prose">${esc(K.prose)}</p>`:''}</div>`;
}
