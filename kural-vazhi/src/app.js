/* ───────────── course map ───────────── */
const SCRIPT_UNITS=[
 {id:'sv',ta:'உயிர்',title:'Vowels',teach:'b1',bi:0},
 {id:'sc',ta:'மெய்',title:'Consonants',teach:'b2',bi:1},
 {id:'ss',ta:'உயிர்மெய்',title:'Vowel signs',teach:'b3',bi:2},
 {id:'sr',ta:'சொற்கள்',title:'Reading words',teach:'b4',bi:3,kurals:[1]}
];
SCRIPT_UNITS.forEach(u=>{u.script=true;u.kurals=u.kurals||[];UBY[u.id]=u});
const SECTIONS=[
 {n:1,ta:'எழுத்து',title:'Read Tamil',blurb:'The script, its sounds, and reading whole words aloud.',units:SCRIPT_UNITS},
 {n:2,ta:'அடிப்படை',title:'Everyday basics',blurb:'Greetings, family, food, numbers, home, describing things and time.',units:UNITS.slice(0,7)},
 {n:3,ta:'அன்றாடம்',title:'Daily life',blurb:'Routines, directions, shopping, health, weather, and talking about the past and the future.',units:UNITS.slice(7,14)},
 {n:4,ta:'உரையாடல்',title:'Conversation',blurb:'Questions, feelings, travel, school and work, festivals, and how Tamil is really spoken.',units:UNITS.slice(14,20)},
 {n:5,ta:'மேலும்',title:'Going further',blurb:'Can and must, if and when, comparing, animals, telling a story, and polite Tamil.',units:UNITS.slice(20)}
];
const STORY_BY={};STORIES.forEach(s=>STORY_BY[s.id]=s);
const NODES=[],NBY={},KURAL_UNIT={};
const L_INFO=[null,['New words','Meet the first words of this unit.'],['Words and phrases','More words, and your first sentences.'],['More phrases','The last new words, and more sentences.'],['Sentences','Build sentences, hear them, and fill the gaps.']];
(function(){
  let n=0;
  SECTIONS.forEach((S_,si)=>S_.units.forEach(u=>{
    u.n=++n;u.sec=S_;u.label=`Unit ${u.n} · ${u.title}`;u.nodes=[];
    const add=o=>{o.unit=u;NODES.push(o);NBY[o.id]=o;u.nodes.push(o)};
    if(u.script){
      add({id:u.teach,type:'teach',title:BASICS[u.bi].title,desc:'A short guide with sounds to tap, then a drill.'});
      add({id:u.id+'-L1',type:'lesson',lv:1,title:'Practice 1',desc:'Recognise and read what you just met.'});
      add({id:u.id+'-L2',type:'lesson',lv:2,title:'Practice 2',desc:'A longer round, with matching and listening.'});
    }else{
      for(let lv=1;lv<=4;lv++){
        add({id:u.id+'-L'+lv,type:'lesson',lv,title:`Lesson ${lv} · ${L_INFO[lv][0]}`,desc:L_INFO[lv][1]});
        if(lv===2&&u.teach){const B=BASICS.find(b=>b.id===u.teach);add({id:u.teach,type:'teach',title:B.title,desc:'A grammar guide with a drill at the end.'})}
      }
      if(u.story){const st=STORY_BY[u.story];add({id:'st-'+st.id,type:'story',sid:st.id,title:`Story · ${st.title}`,desc:st.blurb})}
      add({id:u.id+'-R',type:'review',title:'Unit review',desc:'Everything in this unit at full difficulty. Pass it to complete the unit.'});
    }
    u.kurals.forEach(k=>{const L=BY_N[k];add({id:'k'+k,type:'kural',n:k,title:`Kural ${k} · ${L.theme}`,desc:clean(L.lines[0].join(' '))+' …'});KURAL_UNIT[k]=u});
  }));
})();
const ALL_UNITS=SECTIONS.flatMap(s=>s.units);
const unitDone=u=>u.nodes.every(n=>nodeDone(n.id));
const unitStarted=u=>u.nodes.some(n=>nodeDone(n.id));
const currentNode=()=>NODES.find(n=>!nodeDone(n.id))||null;
const lessonsDone=()=>NODES.filter(n=>(n.type==='lesson'||n.type==='review'||n.type==='teach')&&nodeDone(n.id)).length;
const kuralsDone=()=>LESSONS.filter(L=>isDone(L.n)).length;
const storiesDone=()=>STORIES.filter(s=>nodeDone('st-'+s.id)).length;
const sectionDone=i=>SECTIONS[i].units.every(unitDone);
const courseDone=()=>NODES.every(n=>nodeDone(n.id));

/* ───────────── building sessions ───────────── */
const chunk=(a,n,k)=>{const z=Math.ceil(a.length/n);return a.slice(k*z,(k+1)*z)};
function unitLessonEx(u,lv){
  const ws=unitWords(u),ss=unitSents(u),ex=[],intro=new Set();
  const teach=w=>{if(!state.words[w.sid]&&!intro.has(w.sid)){intro.add(w.sid);ex.push(exIntro(w))}};
  const A=chunk(ws,3,0),B=chunk(ws,3,1),C=chunk(ws,3,2),S1=chunk(ss,3,0),S2=chunk(ss,3,1),S3=chunk(ss,3,2);
  if(!nodeDone(u.id+'-L'+lv)&&u.guide.points[lv-1])ex.push({t:'tip',p:u.guide.points[lv-1],unit:u.title});
  if(lv===1){A.forEach(w=>{teach(w);ex.push(wordEx(w,true))});ex.push(exMatch(A));shuffle(A).slice(0,4).forEach(w=>ex.push(wordEx(w)))}
  else if(lv===2){B.forEach(w=>{teach(w);ex.push(wordEx(w,true))});ex.push(exMatch([...B,...shuffle(A).slice(0,2)]));S1.forEach((s,i)=>ex.push(i%2?exBuildTa(s):exBuildEn(s)));shuffle(B).slice(0,2).forEach(w=>ex.push(wordEx(w)))}
  else if(lv===3){C.forEach(w=>{teach(w);ex.push(wordEx(w,true))});ex.push(exMatch([...C,...shuffle([...A,...B]).slice(0,2)]));S2.forEach(s=>ex.push(sentEx(s)));shuffle(C).slice(0,2).forEach(w=>ex.push(wordEx(w)))}
  else{S3.forEach(s=>ex.push(sentEx(s,true)));shuffle([...S1,...S2]).slice(0,4).forEach(s=>ex.push(sentEx(s,true)));ex.push(exMatch(ws));shuffle(ss).slice(0,2).forEach(s=>ex.push(exFill(s)))}
  return ex.filter(Boolean);
}
function unitReviewEx(u){
  if(u.script)return shuffle(BASICS[u.bi].items()).slice(0,12).map(exScript);
  const ws=shuffle(unitWords(u)),ss=shuffle(unitSents(u)),ex=[];
  ws.slice(0,4).forEach(w=>ex.push(wordEx(w,false,true)));
  ss.slice(0,7).forEach(s=>ex.push(sentEx(s,true)));
  ex.push(exMatch(ws.slice(4)));
  ss.slice(7,9).forEach(s=>ex.push(exFill(s)));
  return shuffle(ex.filter(Boolean));
}
function scriptLessonEx(u,lv){
  const ex=shuffle(BASICS[u.bi].items()).slice(0,lv===1?7:9).map(exScript);
  ex.splice(2,0,exScriptMatch(u.id));
  if(lv===2)ex.splice(6,0,exScriptMatch(u.id));
  if(canListen()){
    const chars=u.id==='sv'?VOWELS:u.id==='sc'?CONS18:u.id==='ss'?(c=>SIGN_LIST.map(s=>c+s))(pick([...'கசதபமலரவ'])):BWORDS.map(w=>w[0]);
    ex.push(exListenLetter(shuffle(chars).slice(0,6)));if(lv===2)ex.push(exListenLetter(shuffle(chars).slice(0,6)));
  }
  return ex;
}
function addKuralWords(L){const now=Date.now();CARD_WORDS.filter(c=>c.Ls.includes(L)).forEach(c=>{if(!state.words[c.id])state.words[c.id]={s:0,d:now,t:now}})}
const bestOf=id=>(state.done[id]||{}).best||0;
function startNode(nd){
  closeSheet();if(!nd)return;
  if(nd.type==='teach'){location.hash='#'+nd.id;return}
  if(nd.type==='kural'){location.hash='#k'+nd.n;return}
  if(nd.type==='story')return startStory(STORY_BY[nd.sid]);
  const u=nd.unit,done=(R,res)=>markNode(nd.id,true,{best:Math.max(res.acc,bestOf(nd.id))});
  if(nd.type==='lesson')startSession({kind:'lesson',node:nd.id,ex:u.script?scriptLessonEx(u,nd.lv):unitLessonEx(u,nd.lv),xp:10,onDone:done});
  else if(nd.type==='review')startSession({kind:'review',node:nd.id,ex:unitReviewEx(u),xp:20,endTitle:'Unit complete!',endTa:'அலகு முடிந்தது',onDone:done});
}
function startTestOut(u){
  startSession({kind:'test',ex:unitReviewEx(u).slice(0,12),hearts:3,xp:15,endTitle:'Unit unlocked!',endTa:'தேர்ச்சி பெற்றீர்கள்',retryCfg:()=>startTestOut(u),
    onDone:()=>u.nodes.forEach(n=>{if(n.type==='lesson'||n.type==='review'||n.type==='teach')markNode(n.id,true,{best:bestOf(n.id)})})});
}
function startDrill(B){
  startSession({kind:'teach',node:B.id,ex:(B.drill?B.drill():shuffle(B.items()).slice(0,8)).map(exScript),xp:10,endTitle:'Guide complete!',endTa:'வழிகாட்டி முடிந்தது',
    onDone:(R,res)=>markNode(B.id,true,{best:Math.max(res.acc,bestOf(B.id))})});
}
function startKuralPractice(L){
  startSession({kind:'kural',node:'k'+L.n,ex:kuralExercises(L),xp:15,endTitle:'Kural learned!',endTa:'குறள் கற்றேன்',onDone:()=>{markNode('k'+L.n,true);addKuralWords(L)}});
}
// placement: four stages of five questions (script, then one stage per later section), three hearts.
// Every stage passed with at most one mistake marks that whole section done.
function startPlacement(){
  closeSheet();
  const stages=[shuffle(BASICS.slice(0,4).flatMap(B=>B.items())).slice(0,5).map(exScript),
    ...[1,2,3,4].map(si=>shuffle(SENTS.filter(x=>SECTIONS[si].units.some(u=>u.id===x.unit))).slice(0,5).map(x=>pick([exBuildEn,exBuildTa,exFill])(x)))];
  const ex=stages.flatMap((a,i)=>a.map(e=>Object.assign(e,{stage:i})));
  startSession({kind:'placement',placement:true,stages:[],ex,hearts:3,xp:10,endTa:'உங்கள் நிலை',onDone:R=>{
    let lv=0;while(lv<5){const g=R.stages[lv];if(!g||g.seen<5||g.bad>1)break;lv++}
    SECTIONS.slice(0,lv).forEach(S_=>S_.units.forEach(u=>u.nodes.forEach(n=>{if(n.type==='lesson'||n.type==='review'||n.type==='teach')markNode(n.id,true,{best:bestOf(n.id)})})));
    R.endTitle=lv>=5?'You placed out of every section':lv?`You start in Section ${lv+1}`:'Start from Section 1';
  }});
}
function showWelcome(){
  prefs.welcomed=true;savePrefs();
  const goals=[[10,'Casual','about 5 minutes'],[20,'Regular','about 10 minutes'],[30,'Serious','about 15 minutes'],[50,'Intense','20 minutes or more']];
  showSheet(`<p class="eyebrow"><span lang="ta">வணக்கம்!</span> Welcome</p><h2 id="shH">Let's get you started</h2>
    <p class="muted">Pick a daily goal. You can change it any time on your profile.</p>
    <div class="goal-pick">${goals.map(([g,l,d])=>`<button type="button" class="gp${prefs.goal===g?' on':''}" data-wgoal="${g}" aria-pressed="${prefs.goal===g}"><b>${l}</b><span>${g} XP a day, ${d}</span></button>`).join('')}</div>
    <p class="muted" style="margin:16px 0 0">Where would you like to begin?</p>
    <div class="actions col"><button type="button" class="btn primary big" data-welcome="start">Start from the beginning</button><button type="button" class="btn big" data-welcome="place">I know some Tamil: find my level</button></div>`);
}
const learnedUnits=()=>UNITS.filter(u=>u.nodes.some(n=>n.type==='lesson'&&nodeDone(n.id)));
const dueWordIds=()=>{const now=Date.now();return Object.keys(state.words).filter(id=>state.words[id].d<=now)};
const kuralCard=id=>CARD_WORDS.find(x=>x.id===id);
function exForWordId(id){
  if(WBY[id])return wordEx(WBY[id]);
  const c=kuralCard(id);
  return c?exFromQ(Object.assign(qMeaning(inLesson(c,c.L),c.L),{key:'kw:'+c.id,sid:c.id})):null;
}
function exFromKey(k){
  const p=k.split(':'),pre=p[0],rest=p.slice(1).join(':');
  if(pre==='uw'){const w=WBY[rest];return w?wordEx(w):null}
  if(pre==='us'){const s=SBY[rest];return s?sentEx(s,true):null}
  if(pre==='kw')return exForWordId(rest);
  if(pre==='kq')return exFromKq(p[1],+p[2]);
  try{return exScript(k)}catch(e){return null}
}
function kuralQuizEx(){
  const ls=LESSONS.filter(L=>isDone(L.n)),pool=ls.length?ls:[BY_N[1],BY_N[108],BY_N[100]];
  const cards=shuffle(CARD_WORDS.filter(c=>c.Ls.some(L=>pool.includes(L)))),ex=[];
  cards.slice(0,4).forEach(c=>{const L=c.Ls.find(x=>pool.includes(x));ex.push(exFromQ(Object.assign(qMeaning(inLesson(c,L),L),{key:'kw:'+c.id,sid:c.id})))});
  cards.slice(4,7).forEach(c=>ex.push(exFromQ(qScript(inLesson(c,c.L)),true)));
  for(let i=0;i<2;i++)ex.push(exFromQ(qComplete(pick(pool))));
  ex.push(exFromQ(qWhich(pick(pool))));
  return shuffle(ex);
}
const PRACTICE={
  mixed:{icon:'redo',title:'Practise everything',d:'Your mistakes, words that are due, and sentences from the units you have started.',count:()=>missKeys().length+dueWordIds().length,
    build:()=>{const us=learnedUnits(),ex=[...missKeys().slice(0,4).map(exFromKey),...shuffle(dueWordIds()).slice(0,4).map(exForWordId),...shuffle(SENTS.filter(s=>us.some(u=>u.id===s.unit))).slice(0,4).map(s=>sentEx(s,true)),...shuffle(krDue()).slice(0,2).map(n=>exKComplete(kuralAt(n)))];return shuffle(ex.filter(Boolean))}},
  mistakes:{icon:'target',title:'Mistakes',d:'Questions you got wrong recently. Each comes back until you get it right.',count:()=>missKeys().length,build:()=>missKeys().slice(0,12).map(exFromKey).filter(Boolean)},
  words:{icon:'cards',title:'Words',d:'Spaced review of the words you have learned, strongest last.',count:()=>dueWordIds().length,
    build:()=>{let ids=dueWordIds();if(ids.length<6)ids=ids.concat(Object.keys(state.words).filter(i=>!ids.includes(i)).sort((a,b)=>state.words[a].s-state.words[b].s));return shuffle(ids.slice(0,12)).map(exForWordId).filter(Boolean)}},
  write:{icon:'pen',title:'Write in Tamil',d:'English to Tamil: build and type sentences and words from the units you have started.',count:()=>null,
    build:()=>{const us=learnedUnits().length?learnedUnits():UNITS.slice(0,2);const ss=shuffle(SENTS.filter(x=>us.some(u=>u.id===x.unit))).slice(0,8),ws=shuffle(WORDS.filter(w=>us.some(u=>u.id===w.unit))).slice(0,4);
      return shuffle([...ss.map((x,i)=>i%2?exTypeTa(x):exBuildTa(x)),...ws.map(exTypeTaWord)])}},
  listen:{icon:'ear',title:'Listening',d:'Hear sentences and words, then build what you heard.',count:()=>null,
    build:()=>{const us=learnedUnits().length?learnedUnits():UNITS.slice(0,2);const ss=shuffle(SENTS.filter(s=>us.some(u=>u.id===s.unit))).slice(0,6),ws=shuffle(WORDS.filter(w=>us.some(u=>u.id===w.unit))).slice(0,4);return shuffle([...ss.map(s=>exBuildTa(s,true)),...ws.map(exListenWord)])}},
  script:{icon:'book',title:'Reading the script',d:'Vowels, consonants, vowel signs and whole words.',count:()=>null,build:()=>shuffle(BASICS.slice(0,4).flatMap(B=>B.items())).slice(0,12).map(exScript)},
  grammar:{icon:'star',title:'Grammar drill',d:'Verbs, case endings and joining rules from the grammar guides.',count:()=>null,build:()=>shuffle(BASICS.slice(4).flatMap(B=>B.items())).slice(0,10).map(exScript)},
  recall:{icon:'leaf',title:'Kural review',d:'Kurals you have learned in the Kural tab come back on a spaced schedule: fill the missing foot, then put each one back together.',count:()=>krDue().length,build:()=>krReviewEx()},
  kural:{icon:'star',title:'Kural word quiz',d:'Words, missing feet and meanings from the twenty kurals with full lessons.',count:()=>null,build:kuralQuizEx}
};
function startPractice(k){
  const P=PRACTICE[k];if(!P)return;
  if(k==='listen'&&!canListen())return;
  const ex=P.build();
  if(!ex.length){toast(k==='recall'?'Learn a kural first: practise any chapter in the Kural tab.':'Nothing to practise here yet. Finish a lesson first.');return}
  startSession({kind:'practice',ex,xp:k==='mixed'?10:8,endTitle:'Practice complete!',endTa:'பயிற்சி முடிந்தது'});
}

/* ───────────── shell: top bar, sheet, toast ───────────── */
const app=$('#app');
function applyPrefs(){document.body.classList.toggle('tr-off',prefs.tr==='off')}
function refreshTop(){
  const el=$('#topStats');if(!el)return;
  const st=streak(),xp=xpToday();
  el.innerHTML=`<a class="ts" href="#profile" title="Days in a row"><span class="ts-i fl${st?' on':''}">${ICON.flame}</span><b class="tnum">${st}</b><span class="sr">day streak</span></a><a class="ts" href="#profile" title="XP today"><span class="ts-i xp">${ICON.bolt}</span><b class="tnum">${xp}</b><small>/${prefs.goal}</small><span class="sr">XP today</span></a>`;
}
let sheetEl=null;
function closeSheet(){if(sheetEl){sheetEl.remove();sheetEl=null}}
function showSheet(html){closeSheet();sheetEl=document.createElement('div');sheetEl.className='sheet-root';sheetEl.innerHTML=`<div class="sheet-back" data-sheet="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shH">${html}</div>`;document.body.appendChild(sheetEl);const b=sheetEl.querySelector('[data-start],[data-test-go]');if(b)b.focus()}
function lessonPreview(nd){
  const u=nd.unit;if(u.script||nd.type!=='lesson')return'';
  const ws=nd.lv<4?chunk(unitWords(u),3,nd.lv-1):[];
  return ws.length?`<div class="sheet-words">${ws.map(w=>`<span class="chip-w"><span lang="ta">${esc(w.ta)}</span><small>${esc(w.en)}</small></span>`).join('')}</div>`:'';
}
function openSheet(nd){
  if(!nd)return;
  const done=nodeDone(nd.id),u=nd.unit,b=state.done[nd.id];
  const xp={lesson:10,review:20,story:done?5:15,teach:10,kural:15}[nd.type];
  const verb={teach:'Open the guide',kural:'Open the kural',story:done?'Read it again':'Start the story',lesson:done?'Practise again':'Start',review:done?'Review again':'Start the review'}[nd.type];
  showSheet(`<p class="eyebrow">${esc(u.label)}</p><h2 id="shH">${esc(nd.title)}</h2><p class="muted">${esc(nd.desc)}</p>${lessonPreview(nd)}
    ${b&&b.best?`<p class="small muted">Best accuracy so far: ${b.best}%</p>`:''}
    <div class="actions"><button type="button" class="btn primary big" data-start="${nd.id}">${verb}<span class="xp-tag">+${xp} XP</span></button><button type="button" class="btn ghost" data-sheet="close">Not now</button></div>`);
}
function openTestSheet(u){
  showSheet(`<p class="eyebrow">${esc(u.label)}</p><h2 id="shH">Test out of this unit?</h2><p class="muted">Twelve questions from the unit, and you have three hearts. Pass and its lessons are marked done, so the path moves on. Its kurals and stories stay open for you.</p>
  <div class="actions"><button type="button" class="btn primary big" data-test-go="${u.id}">${ICON.heart} Start the test</button><button type="button" class="btn ghost" data-sheet="close">Not now</button></div>`);
}
let toastT=null;
function toast(msg){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600)}

/* ───────────── path (home) ───────────── */
function todayCard(cur){
  const xp=xpToday(),goal=prefs.goal,pct=Math.min(1,xp/goal),st=streak(),r=26,C=2*Math.PI*r;
  const curLabel=cur?(cur.type==='lesson'||cur.type==='review'?'Continue':'Open'):'';
  return `<section class="today-card" aria-label="Today">
    <div class="ring" role="img" aria-label="${xp} of ${goal} XP today"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="ring-bg"/><circle cx="32" cy="32" r="${r}" class="ring-fg" stroke-dasharray="${(C*pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><span class="ring-ic">${xp>=goal?ICON.check:ICON.bolt}</span></div>
    <div class="tc-txt"><p class="eyebrow">Today</p><p class="tc-big"><b class="tnum">${xp}</b> / ${goal} XP${xp>=goal?' · goal reached':''}</p><p class="muted small tc-st">${st?`${ICON.flame}<span>${st}-day streak</span>`:'<span>Finish a lesson to start a streak.</span>'}</p></div>
    ${cur?`<div class="tc-act"><button type="button" class="btn primary" data-start="${cur.id}">${curLabel}</button><p class="muted small">${esc(cur.unit.label)}</p></div>`:`<div class="tc-act"><a class="btn primary" href="#practice">Practise</a><p class="muted small">You've finished the path.</p></div>`}
  </section>`;
}
function nodeHTML(nd,i,cur){
  const done=nodeDone(nd.id),isCur=nd===cur,x=Math.sin(i*1.1+nd.unit.n*1.7).toFixed(2);
  const ic={lesson:ICON.star,teach:ICON.book,kural:ICON.leaf,story:ICON.chat,review:ICON.trophy}[nd.type];
  const lab={lesson:nd.unit.script?'Practice '+nd.lv:'Lesson '+nd.lv,teach:'Guide',kural:'Kural '+nd.n,story:'Story',review:'Review'}[nd.type];
  return `<li class="pn" style="--x:${x}"><button type="button" class="pnode t-${nd.type}${done?' done':''}${isCur?' cur':''}" data-node="${nd.id}" aria-label="${esc(nd.title)}${done?', done':isCur?', up next':''}">${ic}${done?`<span class="pn-check">${ICON.check}</span>`:''}</button>${isCur?'<span class="pn-start" aria-hidden="true">Start</span>':''}<span class="pn-lab">${esc(lab)}</span></li>`;
}
function unitHTML(u,cur){
  const ud=unitDone(u),c=(u.n-1)%4+1;
  return `<div class="unit-block u-c${c}" id="unit-${u.id}">
    <div class="ubanner"><div class="ub-txt"><p class="ub-k">Unit ${u.n}</p><h3>${esc(u.title)}</h3><p class="ub-ta" lang="ta">${esc(u.ta)}</p></div>
    <div class="ub-acts"><a class="btn small onband" href="${u.script?'#'+u.teach:'#guide-'+u.id}">${ICON.book}<span>Guide</span></a>${ud?`<span class="ub-done">${ICON.check}<span>Complete</span></span>`:`<button type="button" class="btn small onband" data-test="${u.id}">${ICON.jump}<span>Test out</span></button>`}</div></div>
    <ol class="path">${u.nodes.map((nd,i)=>nodeHTML(nd,i,cur)).join('')}</ol></div>`;
}
function renderLearn(){
  const cur=currentNode();
  let h=todayCard(cur);
  h+=kotdHTML()+kuralStrip();
  if(lessonsDone()<3)h+=`<p class="place-note muted small">Already know some Tamil? <button type="button" class="linkbtn" data-act="place">Find your level</button> and skip ahead.</p>`;
  SECTIONS.forEach((S_,si)=>{
    const tot=S_.units.reduce((a,u)=>a+u.nodes.length,0),dn=S_.units.reduce((a,u)=>a+u.nodes.filter(n=>nodeDone(n.id)).length,0);
    h+=`<section class="psec" aria-labelledby="psec${si}"><div class="psec-head"><p class="eyebrow">Section ${S_.n} · ${ta(S_.ta)}</p><h2 id="psec${si}">${esc(S_.title)}</h2><p class="muted">${esc(S_.blurb)}</p>
      <div class="psec-prog"><div class="psec-bar"><i style="width:${Math.round(100*dn/tot)}%"></i></div><span class="muted small tnum">${dn} of ${tot}</span></div></div>
      ${S_.units.map(u=>unitHTML(u,cur)).join('')}</section>`;
  });
  app.innerHTML=h;
}
function scrollToCurrent(){
  const el=$('.pnode.cur');if(!el||el===$('.pnode'))return;
  el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function nodeLink(nd,lab,cls){
  const page=nd.type==='teach'||nd.type==='kural';
  return `<a class="${cls||''}" href="${nd.type==='teach'?'#'+nd.id:nd.type==='kural'?'#k'+nd.n:'#learn'}"${page?'':` data-go-node="${nd.id}"`}><small>${lab}</small>${esc(nd.title)}</a>`;
}
function pagerHTML(id){
  const i=NODES.findIndex(n=>n.id===id),p=NODES[i-1],n=NODES[i+1];
  return `<nav class="pager" aria-label="Previous and next">${p?nodeLink(p,'← Previous'):''}${n?nodeLink(n,'Next →','next'):''}</nav>`;
}

/* ───────────── unit guidebook ───────────── */
const trSpan=s=>prefs.tr==='off'?'':`<span class="tr">${esc(tr(s))}</span>`;
function renderGuide(u){
  const ws=unitWords(u),ss=unitSents(u),next=u.nodes.find(n=>!nodeDone(n.id));
  app.innerHTML=`
  <nav class="crumbs"><a href="#learn">← The path</a><span class="muted">${esc(u.label)}</span></nav>
  <header class="l-head"><p class="eyebrow">Guidebook · ${ta(u.ta)}</p><h1>${esc(u.title)}</h1><p class="lede">${taWrap(u.guide.intro)}</p><div class="toolbar">${segHTML()}</div></header>
  ${u.guide.points.map((p,i)=>`<section class="sec"${i?'':' style="margin-top:28px"'}><p class="eyebrow">Key idea ${i+1}</p><h2>${taWrap(p.h)}</h2><p class="gram-b">${taWrap(p.b)}</p><div class="ex">${p.ex.map(([a,b])=>`<div class="ex-row"><span class="ex-ta"><span lang="ta">${esc(a)}</span>${trSpan(a)}</span><span class="ex-en">${esc(b)}</span></div>`).join('')}</div></section>`).join('')}
  <section class="sec"><p class="eyebrow">${ta('சொற்கள்')} · Words</p><h2>Vocabulary</h2>
    <div class="vocab">${ws.map(w=>`<div class="vw">${w.pic?`<span class="vw-pic" aria-hidden="true">${esc(w.pic)}</span>`:'<span class="vw-pic"></span>'}<div class="vw-main"><span class="vw-ta" lang="ta">${esc(w.ta)}</span>${trSpan(w.ta)}</div><div class="vw-en">${esc(w.alts.join(', '))}${w.sp?`<span class="vw-sp"><span class="label">Spoken</span><span lang="ta">${esc(w.sp)}</span></span>`:''}</div>${spkBtn(w.ta)}</div>`).join('')}</div></section>
  <section class="sec"><p class="eyebrow">${ta('வாக்கியங்கள்')} · Sentences</p><h2>Key sentences</h2>
    ${ss.map(s=>`<div class="sent"><p class="st" lang="ta">${esc(s.ta)}</p>${prefs.tr==='off'?'':`<p class="tr">${esc(tr(s.ta))}</p>`}<p class="gl"><strong>${esc(s.en)}</strong>${s.sp?` · spoken: <span lang="ta">${esc(s.sp)}</span>`:''}</p>${spkBtn(s.ta)}</div>`).join('')}</section>
  ${next?`<div class="actions" style="margin-top:28px"><button type="button" class="btn primary" data-start="${next.id}">${nodeDone(u.nodes[0].id)?'Continue the unit':'Start the unit'}</button></div>`:''}`;
}

/* ───────────── grammar and script guide pages ───────────── */
function bDoneBoxHTML(B){
  const s=state.done[B.id];
  return s&&s.on?`<button type="button" class="btn primary" disabled>${CHECK} Done</button><span>${s.best?`Best drill score: ${s.best}%.`:'Marked as known.'}</span><button type="button" class="linkbtn" data-act="bundo">Undo</button>`
                :`<span>Already know this?</span><button type="button" class="linkbtn" data-act="bskip">Mark it done</button>`;
}
function renderBasic(B){
  const nd=NBY[B.id];
  app.innerHTML=`
  <nav class="crumbs"><a href="#learn">← The path</a><span class="muted">${nd?esc(nd.unit.label):''}</span></nav>
  <header class="l-head"><p class="eyebrow">${ta('வழிகாட்டி')} · Guide · ${ta(B.ta)}</p><h1>${esc(B.title)}</h1><p class="lede">${B.lede}</p><div class="toolbar">${segHTML()}</div></header>
  ${B.body()}
  <section class="sec"><p class="eyebrow">${ta('பயிற்சி')} · Drill</p><h2>Check what you've learned</h2>
    <p class="gram-b">Eight quick questions. Finishing them marks this guide as done.</p>
    <div class="actions"><button type="button" class="btn primary" data-act="bdrill">Start the drill</button></div>
    <div class="done-box" id="bDoneBox">${bDoneBoxHTML(B)}</div></section>
  ${pagerHTML(B.id)}`;
}

/* ───────────── practice hub ───────────── */
function renderPractice(){
  const due=dueWordIds().length,mk=missKeys().length;
  const card=k=>{const P=PRACTICE[k],n=P.count(),off=k==='listen'&&!canListen();
    return `<div class="pcard"><span class="pc-ic">${ICON[P.icon]}</span><div class="pc-txt"><h3>${esc(P.title)}${n?` <span class="badge tnum">${n}</span>`:''}</h3><p class="muted small">${off?(speech?'Listening is paused for a few minutes.':'Needs a device or browser that can speak Tamil.'):esc(P.d)}</p></div>
    <button type="button" class="btn${k==='mixed'?' primary':''}" data-prac="${k}"${off?' disabled':''}>Start</button></div>`};
  app.innerHTML=`
  <header class="l-head"><p class="eyebrow">${ta('பயிற்சி')} · Practice</p><h1>Keep it fresh</h1><p class="lede">Short sessions built from what you've already learned. Words come back on a spaced schedule; mistakes come back until you get them right.</p></header>
  <div class="stats">
    <div class="stat"><span class="num tnum">${wordsLearned()}</span><span class="lab">words learned</span></div>
    <div class="stat"><span class="num tnum">${due}</span><span class="lab">due for review</span></div>
    <div class="stat"><span class="num tnum">${mk}</span><span class="lab">mistakes to fix</span></div>
  </div>
  <section class="sec" style="margin-top:28px"><div class="pcards">${Object.keys(PRACTICE).map(card).join('')}
    <div class="pcard"><span class="pc-ic">${ICON.cards}</span><div class="pc-txt"><h3>Flashcards${fcDue().length?` <span class="badge tnum">${fcDue().length}</span>`:''}</h3><p class="muted small">Flip through your words at your own pace, with their kural or sentence for context.</p></div><a class="btn" href="#cards">Open</a></div>
    <div class="pcard"><span class="pc-ic">${ICON.book}</span><div class="pc-txt"><h3>Word list</h3><p class="muted small">Every word you've learned, how strong it is, and when it's due. Searchable.</p></div><a class="btn" href="#words">Open</a></div>
  </div>${prefs.noListenUntil>Date.now()?`<p class="small muted" style="margin-top:12px">Listening exercises are paused. <button type="button" class="linkbtn" data-act="listen-on">Turn them back on</button></p>`:''}</section>`;
}

/* ───────────── flashcards ───────────── */
let FC=null;
function fcDeck(){
  const out=[],seen=new Set();
  WORDS.forEach(w=>{if(w.sid!==w.id||seen.has(w.id)||!state.words[w.id])return;seen.add(w.id);out.push({id:w.id,ta:w.ta,gs:w.alts,sp:w.sp,u:UBY[w.unit]})});
  CARD_WORDS.forEach(c=>{if(state.words[c.id])out.push({id:c.id,ta:c.t,gs:c.gs,note:c.n,today:c.m,card:c})});
  return out;
}
const fcDue=()=>{const now=Date.now();return fcDeck().filter(c=>state.words[c.id].d<=now)};
const lineOf=(L,c)=>c<L.lines[0].length?0:1;
function fcContext(c){
  if(c.card){
    const L=c.card.Ls.find(x=>isDone(x.n))||c.card.L,w=inLesson(c.card,L),k0=w.cs[0],li=lineOf(L,k0);let k=li===0?0:L.lines[0].length;
    return `<p class="card-ctx" lang="ta">${L.lines[li].map(f=>{const i=k++;return i===k0?`<mark>${esc(clean(f))}</mark>`:esc(clean(f))}).join(' ')}</p><p class="card-meta">Kural ${L.n}</p>`;
  }
  const s=SENTS.find(x=>x.unit===c.u.id&&tokTa(x.ta).includes(c.ta));
  return `${s?`<p class="card-ctx" lang="ta">${tokTa(s.ta).map(t=>t===c.ta?`<mark>${esc(t)}</mark>`:esc(t)).join(' ')}</p>`:''}<p class="card-meta">${esc(c.u.label)}</p>`;
}
function renderCards(){
  const deck=fcDeck(),due=fcDue();
  let inner;
  if(!FC){
    inner=!deck.length?`<div class="panel"><p>Your deck fills up as you finish lessons and kurals.</p><div class="actions"><a class="btn primary" href="#learn">Go to the path</a></div></div>`
      :due.length?`<div class="panel"><p>${due.length} ${due.length===1?'card is':'cards are'} ready for review, out of ${deck.length} in your deck.</p><div class="actions"><button type="button" class="btn primary" data-act="fc-due">Review due cards</button><button type="button" class="btn" data-act="fc-all">Shuffle the whole deck</button></div></div>`
      :`<div class="panel"><p>You're caught up. ${deck.length} cards in your deck.</p><div class="actions"><button type="button" class="btn" data-act="fc-all">Review anyway</button></div></div>`;
  }else if(FC.i>=FC.q.length){
    inner=`<div class="panel"><p><strong>Round finished.</strong> ${FC.got} of ${FC.seen} on the first try.</p><div class="actions"><button type="button" class="btn primary" data-act="fc-close">Done</button></div></div>`;
  }else{
    const c=FC.q[FC.i];
    inner=`<div class="card">
      <p class="card-meta tnum">Card ${FC.i+1} of ${FC.q.length}</p>
      <p class="card-ta" lang="ta">${esc(c.ta)}</p>
      ${fcContext(c)}
      <div class="card-back"${FC.shown?'':' hidden'}>
        ${prefs.tr==='off'?'':`<span class="tr">${esc(tr(c.ta))}</span>`}
        <p class="card-g">${esc(c.gs.join(' · '))}</p>
        ${c.note?`<p class="muted small">${esc(c.note)}</p>`:''}
        ${c.today?`<p class="w-m"><span class="label">Today</span>${ta(c.today)}</p>`:''}
        ${c.sp?`<p class="w-m"><span class="label">Spoken</span>${ta(c.sp)}</p>`:''}
      </div>
      <div class="card-actions">${FC.shown?`<button type="button" class="btn" data-act="fc-again">Again</button><button type="button" class="btn primary" data-act="fc-got">Got it</button>`:`<button type="button" class="btn primary" data-act="fc-show">Show meaning</button>`}${spkBtn(c.ta)}</div>
    </div><p class="muted small center" style="margin-top:10px">Keys: Space to flip, 1 for again, 2 for got it.</p>`;
  }
  app.innerHTML=`<nav class="crumbs"><a href="#practice">← Practice</a><span class="muted tnum">${deck.length} cards</span></nav>
  <header class="l-head"><p class="eyebrow">${ta('அட்டைகள்')} · Flashcards</p><h1>Your words</h1></header>${inner}`;
}
function fcStart(cards){FC={q:shuffle(cards).slice(0,20),i:0,shown:false,got:0,seen:0,missed:new Set()};renderCards()}
function fcGrade(ok){
  const c=FC.q[FC.i];
  if(!FC.missed.has(c.id)){FC.seen++;if(ok)FC.got++}
  seeWord(c.id,ok);persist();
  if(!ok&&!FC.missed.has(c.id)){FC.missed.add(c.id);FC.q.push(c)}
  FC.i++;FC.shown=false;renderCards();
}

/* ───────────── word list ───────────── */
function renderWords(){
  const groups=UNITS.map(u=>({u,ws:unitWords(u).filter(w=>w.sid===w.id&&state.words[w.id])})).filter(g=>g.ws.length);
  const kws=CARD_WORDS.filter(c=>state.words[c.id]),now=Date.now();
  const row=(id,t,en,extra)=>{const s=state.words[id];return `<div class="wl" data-q="${esc((t+' '+en+' '+spokenWord(t)).toLowerCase())}"><div class="wl-main"><span class="wl-ta" lang="ta">${esc(t)}</span>${trSpan(t)}</div><div class="wl-en">${esc(en)}${extra||''}</div><span class="smeter" role="img" aria-label="Strength ${s.s} of 6">${[1,2,3,4,5,6].map(i=>`<i${i<=s.s?' class="on"':''}></i>`).join('')}</span>${s.d<=now?'<span class="due">Due</span>':'<span></span>'}${spkBtn(t)}</div>`};
  app.innerHTML=`<nav class="crumbs"><a href="#practice">← Practice</a><span class="muted tnum">${wordsLearned()} words</span></nav>
  <header class="l-head"><p class="eyebrow">${ta('சொற்கள்')} · Words</p><h1>Words you've learned</h1><p class="lede">Each bar fills as you get a word right over several days. Words marked Due are ready for review.</p>
    <div class="ask-row" style="max-width:420px"><label class="sr" for="wordsQ">Search your words</label><input id="wordsQ" type="search" placeholder="Search in Tamil or English" autocomplete="off"></div></header>
  ${!groups.length&&!kws.length?`<div class="panel"><p>Words appear here once you've met them in a lesson.</p><div class="actions"><a class="btn primary" href="#learn">Go to the path</a></div></div>`:''}
  ${groups.map(g=>`<section class="sec wl-g"><h2>${esc(g.u.label)}</h2>${g.ws.map(w=>row(w.id,w.ta,w.alts.join(', '),w.sp?` <span class="muted">· spoken <span lang="ta">${esc(w.sp)}</span></span>`:'')).join('')}</section>`).join('')}
  ${kws.length?`<section class="sec wl-g"><h2>From the kurals</h2>${kws.map(c=>row(c.id,c.t,c.gs.join('; '),` <span class="muted">· Kural ${c.L.n}</span>`)).join('')}</section>`:''}
  <p class="muted" id="wordsNone" hidden>No words match that search.</p>`;
}
function filterWords(q){
  q=q.trim().toLowerCase();let any=false;
  $$('.wl').forEach(r=>{const on=!q||r.dataset.q.includes(q);r.hidden=!on;if(on)any=true});
  $$('.wl-g').forEach(g=>{g.hidden=!g.querySelector('.wl:not([hidden])')});
  const n=$('#wordsNone');if(n)n.hidden=any;
}

/* ───────────── stories ───────────── */
function renderStories(){
  app.innerHTML=`<header class="l-head"><p class="eyebrow">${ta('கதைகள்')} · Stories</p><h1>Short stories</h1><p class="lede">Everyday scenes, one line at a time. Tap a line to see what it means, and answer the questions as you go. Each story uses the words from one unit.</p></header>
  <div class="stories">${STORIES.map(st=>{const u=UBY[st.unit],done=nodeDone('st-'+st.id),ready=unitStarted(u);
    return `<button type="button" class="story-card${done?' done':''}" data-story="${st.id}"><span class="sc-ic">${ICON.chat}</span><span class="sc-txt"><span class="sc-ta" lang="ta">${esc(st.ta)}</span><span class="sc-en">${esc(st.title)}</span><span class="muted small">${esc(st.blurb)}</span><span class="sc-meta small">${done?'Read · ':''}${ready?'':'Best after '}Unit ${u.n}: ${esc(u.title)}</span></span>${done?`<span class="sc-done">${ICON.check}</span>`:''}</button>`}).join('')}</div>`;
}

/* ───────────── profile ───────────── */
function achBadge(a,earned){
  const ic=a.id==='krall'?ICON.trophy:/^kr/.test(a.id)?ICON.book:/^streak/.test(a.id)?ICON.flame:/^kural/.test(a.id)?ICON.leaf:/^words/.test(a.id)?ICON.book:/^stor/.test(a.id)?ICON.chat:/^xp/.test(a.id)?ICON.bolt:a.id==='perfect'?ICON.target:a.id==='script'?'<span class="b-letter" lang="ta">அ</span>':a.id==='first'?ICON.star:ICON.trophy;
  return `<span class="ach-b${earned?' on':''}" aria-hidden="true">${ic}</span>`;
}
function weekChart(){
  const days=[];
  for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push({lab:d.toLocaleDateString('en-GB',{weekday:'short'}),xp:xpOn(dayKey(d)),today:i===0})}
  const goal=prefs.goal,max=Math.max(goal,...days.map(d=>d.xp))*1.18,h=v=>(100*v/max).toFixed(1);
  return `<figure class="wk"><figcaption class="wk-cap">XP each day, last 7 days</figcaption>
    <div class="wk-area">${days.map(d=>`<div class="wk-col"><span class="wk-bar${d.today?' today':''}${d.xp?'':' zero'}" style="height:${d.xp?h(d.xp):0}%" tabindex="0" role="img" aria-label="${d.lab}: ${d.xp} XP"><span class="wk-tip">${d.lab} · ${d.xp} XP</span>${d.today&&d.xp?`<span class="wk-val tnum">${d.xp}</span>`:''}</span></div>`).join('')}
      <div class="wk-goal" style="bottom:${h(goal)}%"><span>Goal ${goal}</span></div></div>
    <div class="wk-labs">${days.map(d=>`<span${d.today?' class="today"':''}>${d.today?'Today':d.lab}</span>`).join('')}</div>
    <table class="sr"><caption>XP by day</caption><tbody>${days.map(d=>`<tr><th scope="row">${d.today?'Today':d.lab}</th><td>${d.xp}</td></tr>`).join('')}</tbody></table></figure>`;
}
function streakCal(){
  const cells=[],d=new Date();d.setDate(d.getDate()-34);
  for(let i=0;i<35;i++){const k=dayKey(d),x=xpOn(k);cells.push(`<span class="cal-c ${x>=prefs.goal?'met':x>0?'some':''}${i===34?' today':''}" title="${d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}: ${x} XP"></span>`);d.setDate(d.getDate()+1)}
  return `<div class="cal" role="img" aria-label="Practice over the last five weeks">${cells.join('')}</div><div class="cal-key small muted"><span><i class="cal-c met"></i>Goal met</span><span><i class="cal-c some"></i>Some practice</span><span><i class="cal-c"></i>None</span></div>`;
}
let resetAsk=false;
function renderProfile(){
  const earned=ACH.filter(a=>state.ach[a.id]).length;
  const goals=[[10,'Casual'],[20,'Regular'],[30,'Serious'],[50,'Intense']];
  app.innerHTML=`
  <header class="l-head"><p class="eyebrow">${ta('என் பக்கம்')} · Profile</p><h1>Your progress</h1></header>
  <div class="stats six">
    <div class="stat"><span class="num tnum">${streak()}</span><span class="lab">day streak</span></div>
    <div class="stat"><span class="num tnum">${bestStreak()}</span><span class="lab">best streak</span></div>
    <div class="stat"><span class="num tnum">${totalXP()}</span><span class="lab">total XP</span></div>
    <div class="stat"><span class="num tnum">${wordsLearned()}</span><span class="lab">words learned</span></div>
    <div class="stat"><span class="num tnum">${lessonsDone()}</span><span class="lab">lessons done</span></div>
    <div class="stat"><span class="num tnum">${kuralsRead()}<small>/1330</small></span><span class="lab">kurals read</span></div>
  </div>
  <section class="sec"><p class="eyebrow">This week</p><h2>Daily XP</h2>${weekChart()}</section>
  <section class="sec"><p class="eyebrow">Streak</p><h2>Last five weeks</h2>${streakCal()}</section>
  <section class="sec"><p class="eyebrow">${ta('விருதுகள்')} · Achievements</p><h2>${earned} of ${ACH.length} earned</h2>
    <div class="achs">${ACH.map(a=>{const on=!!state.ach[a.id];return `<div class="ach${on?' on':''}">${achBadge(a,on)}<div><strong>${esc(a.en)}</strong> <span class="small muted" lang="ta">${esc(a.ta)}</span><p class="small muted">${esc(a.d)}</p></div></div>`}).join('')}</div></section>
  <section class="sec"><p class="eyebrow">Settings</p><h2>Make it yours</h2>
    <div class="set">
      <div class="set-row"><div><b>Daily goal</b><p class="muted small">How much XP to aim for each day.</p></div><div class="seg" role="group" aria-label="Daily goal">${goals.map(([g,l])=>`<button type="button" data-goal="${g}" aria-pressed="${prefs.goal===g}">${l} · ${g}</button>`).join('')}</div></div>
      <div class="set-row"><div><b>Reading guide</b><p class="muted small">How Tamil is spelled out in Latin letters.</p></div><div>${segHTML()}</div></div>
      <label class="set-row sw" for="setSfx"><div><b>Sound effects</b><p class="muted small">Chimes for right and wrong answers.</p></div><input type="checkbox" id="setSfx"${prefs.sfx?' checked':''}></label>
      <label class="set-row sw" for="setAuto"><div><b>Play Tamil audio automatically</b><p class="muted small">When a device voice is available.</p></div><input type="checkbox" id="setAuto"${prefs.auto?' checked':''}></label>
      <label class="set-row sw" for="setSpk"><div><b>Show spoken Tamil</b><p class="muted small">Everyday forms next to written ones, plus spoken exercises.</p></div><input type="checkbox" id="setSpk"${prefs.spk?' checked':''}></label>
      <div class="set-row"><div><b>Reset progress</b><p class="muted small">Clears lessons, words, XP and achievements${remote?' on every device':' in this browser'}.</p></div>
        <div class="actions">${resetAsk?`<span class="small">Erase everything?</span><button type="button" class="btn danger" data-act="reset-yes">Erase</button><button type="button" class="btn ghost" data-act="reset-no">Keep it</button>`:`<button type="button" class="btn ghost" data-act="reset">Reset…</button>`}</div></div>
    </div></section>`;
}

/* ───────────── router ───────────── */
let view='learn',cur=null,curB=null,curU=null,curCh=1,curK=null,scrollId=null;
const VIEWS=['learn','kural','practice','stories','letters','profile','cards','words'];
const TAB_OF={lesson:'learn',basic:'learn',guide:'learn',cards:'practice',words:'practice',chapter:'kural',kread:'kural'};
function route(){
  const h=location.hash.replace('#','');let m;
  const pv=view,pk=curK;
  if(SES){SES=null;const el=$('#player');if(el){el.hidden=true;el.innerHTML=''}document.body.classList.remove('in-player')}
  closeSheet();
  if(VIEWS.includes(h))view=h;
  else if(h==='review'){view='practice'}
  else if((m=/^b([1-7])$/.exec(h))){view='basic';curB=BASICS[+m[1]-1]}
  else if((m=/^k(\d+)$/.exec(h))&&BY_N[m[1]]){view='lesson';cur=BY_N[m[1]]}
  else if((m=/^guide-(u\d+)$/.exec(h))&&UBY[m[1]]){view='guide';curU=UBY[m[1]]}
  else if((m=/^ch-(\d+)$/.exec(h))&&chapterAt(m[1])){view='chapter';curCh=+m[1]}
  else if((m=/^kural-(\d+)$/.exec(h))&&kuralAt(m[1])){view='kread';curK=kuralAt(m[1])}
  else view='learn';
  if(view!=='cards')FC=null;
  if(brkCtl){brkCtl.abort();brkCtl=null}
  scrollId=view==='chapter'&&pv==='kread'&&pk&&pk.ch===curCh?'kc-'+pk.n:null;
  resetAsk=false;
  render(true);
}
function render(top){
  applyPrefs();
  const tab=TAB_OF[view]||view;
  $$('[data-tab]').forEach(a=>{a.dataset.tab===tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  ({learn:renderLearn,kural:renderKural,chapter:()=>renderChapter(curCh),kread:()=>renderKuralPage(curK),practice:renderPractice,stories:renderStories,letters:renderLetters,profile:renderProfile,cards:renderCards,words:renderWords,basic:()=>renderBasic(curB),lesson:()=>renderLesson(cur),guide:()=>renderGuide(curU)})[view]();
  refreshTop();
  if(top){window.scrollTo(0,0);if(view==='learn')requestAnimationFrame(scrollToCurrent);if(scrollId){const el=document.getElementById(scrollId);scrollId=null;if(el)el.scrollIntoView({block:'center'})}}
}
window.addEventListener('hashchange',route);

/* ───────────── events ───────────── */
document.addEventListener('click',e=>{
  const t=e.target;if(t.closest('#player'))return;
  const s=t.closest('[data-say]');if(s){if(s.hasAttribute('data-reveal'))s.classList.toggle('shown');say(s.dataset.say,!!s.dataset.slow);return}
  if(t.closest('[data-sheet="close"]'))return closeSheet();
  const nd=t.closest('[data-node]');if(nd)return openSheet(NBY[nd.dataset.node]);
  const st=t.closest('[data-start]');if(st)return startNode(NBY[st.dataset.start]);
  const go=t.closest('[data-go-node]');if(go){e.preventDefault();return startNode(NBY[go.dataset.goNode])}
  const tst=t.closest('[data-test]');if(tst)return openTestSheet(UBY[tst.dataset.test]);
  const tg=t.closest('[data-test-go]');if(tg){closeSheet();return startTestOut(UBY[tg.dataset.testGo])}
  const pr=t.closest('[data-prac]');if(pr)return startPractice(pr.dataset.prac);
  const wg=t.closest('[data-wgoal]');if(wg){prefs.goal=+wg.dataset.wgoal;savePrefs();$$('[data-wgoal]').forEach(b=>{const on=b===wg;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});refreshTop();return}
  const wl=t.closest('[data-welcome]');if(wl){closeSheet();if(wl.dataset.welcome==='place')return startPlacement();return startNode(currentNode())}
  const sy=t.closest('[data-story]');if(sy)return startStory(STORY_BY[sy.dataset.story]);
  const cir=t.closest('.cir');if(cir)return selectCir(+cir.dataset.c);
  const trb=t.closest('[data-tr]');if(trb){prefs.tr=trb.dataset.tr;savePrefs();const y=window.scrollY;render(false);window.scrollTo(0,y);return}
  const gl=t.closest('[data-goal]');if(gl){prefs.goal=+gl.dataset.goal;savePrefs();const y=window.scrollY;render(false);window.scrollTo(0,y);return}
  if(t.closest('#splitBtn')){prefs.split=!prefs.split;savePrefs();$('#split').hidden=!prefs.split;$('#splitBtn').setAttribute('aria-pressed',String(prefs.split));return}
  const cons=t.closest('[data-cons]');if(cons){selCons=cons.dataset.cons;$$('[data-cons]').forEach(b=>b.setAttribute('aria-pressed',String(b===cons)));$('#uyirmei').innerHTML=uyirmeiTiles(selCons);return}
  const chip=t.closest('[data-ask]');if(chip)return ask(chip.dataset.ask);
  if(t.closest('#askStop')){if(askCtl)askCtl.abort();return}
  const w=t.closest('.w');if(w&&view==='lesson')return selectCir(+w.dataset.cs.split(',')[0]);
  const kr=t.closest('[data-kread]');if(kr){toggleRead(+kr.dataset.kread);if(view==='kread'){const b=$('#kStatus');if(b)b.innerHTML=kStatusHTML(curK)}else{const y=window.scrollY;render(false);window.scrollTo(0,y)}return}
  const cr=t.closest('[data-chread]');if(cr){readChapter(+cr.dataset.chread);const y=window.scrollY;render(false);window.scrollTo(0,y);return}
  const cp=t.closest('[data-chprac]');if(cp)return startChapter(+cp.dataset.chprac);
  const pl=t.closest('[data-pal]');if(pl){libPal=+pl.dataset.pal;prefs.libPal=libPal;savePrefs();const y=window.scrollY;render(false);window.scrollTo(0,y);return}
  const bk=t.closest('[data-brk]');if(bk)return breakDown(+bk.dataset.brk);
  if(t.closest('#brkStop')){if(brkCtl)brkCtl.abort();return}
  const a=t.closest('[data-act]');if(!a)return;
  const act=a.dataset.act;
  if(act==='learn'||act==='undo'){markNode('k'+cur.n,act==='learn');if(act==='learn'){addKuralWords(cur);persist();checkAch({})}$('#doneBox').innerHTML=doneBoxHTML(cur,act==='learn',CARD_WORDS.filter(x=>x.Ls.includes(cur)).length);refreshTop()}
  else if(act==='kpractice')startKuralPractice(cur);
  else if(act==='bdrill')startDrill(curB);
  else if(act==='bskip'||act==='bundo'){markNode(curB.id,act==='bskip',{best:bestOf(curB.id)});$('#bDoneBox').innerHTML=bDoneBoxHTML(curB)}
  else if(act==='fc-due')fcStart(fcDue());
  else if(act==='fc-all')fcStart(fcDeck());
  else if(act==='fc-show'){FC.shown=true;renderCards();const g=$('[data-act="fc-got"]');g&&g.focus()}
  else if(act==='fc-got')fcGrade(true);
  else if(act==='fc-again')fcGrade(false);
  else if(act==='fc-close'){FC=null;renderCards()}
  else if(act==='place')startPlacement();
  else if(act==='listen-on'){prefs.noListenUntil=0;savePrefs();render(false)}
  else if(act==='reset'){resetAsk=true;render(false)}
  else if(act==='reset-no'){resetAsk=false;render(false)}
  else if(act==='reset-yes'){resetAsk=false;state=emptyState();persist();toast('Progress erased.');render(false)}
});
document.addEventListener('change',e=>{
  const id=e.target.id,map={setSfx:'sfx',setAuto:'auto',setSpk:'spk'};
  if(map[id]){prefs[map[id]]=e.target.checked;savePrefs();if(id==='setSfx'&&prefs.sfx)SFX.ok()}
});
app.addEventListener('input',e=>{if(e.target.id==='wordsQ')filterWords(e.target.value);else if(e.target.id==='libQ'){clearTimeout(libT);libT=setTimeout(runLibSearch,140)}});
app.addEventListener('submit',e=>{if(e.target.id==='askForm'){e.preventDefault();const v=$('#askIn').value;if(v.trim())ask(v)}
  else if(e.target.id==='libSearch'){e.preventDefault();const q=$('#libQ').value.trim();if(/^\d+$/.test(q)&&kuralAt(q)){libQ='';location.hash='#kural-'+(+q)}else{clearTimeout(libT);runLibSearch()}}});
document.addEventListener('keydown',e=>{
  if(SES)return;
  if(e.key==='Escape'&&sheetEl){closeSheet();return}
  if(view!=='cards'||!FC||e.target.closest('input,textarea')||FC.i>=FC.q.length)return;
  if(!FC.shown&&(e.key===' '||e.key==='Enter')){e.preventDefault();FC.shown=true;renderCards()}
  else if(FC.shown&&e.key==='1')fcGrade(false);
  else if(FC.shown&&e.key==='2')fcGrade(true);
});

$$('[data-ic]').forEach(el=>{el.innerHTML=ICON[el.dataset.ic]||''});
route();
if(!prefs.welcomed&&!totalXP()&&!Object.keys(state.done).length&&view==='learn')showWelcome();
initSpeech();
initRemote();
