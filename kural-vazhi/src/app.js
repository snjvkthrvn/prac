/* ───────────── shell: top bar, sheet, toast ───────────── */
const app=$('#app');
function applyPrefs(){document.body.classList.toggle('tr-off',prefs.tr==='off');document.body.classList.toggle('ai-free',!!prefs.aiFree);
  if(prefs.theme&&prefs.theme!=='auto')document.documentElement.dataset.theme=prefs.theme;else delete document.documentElement.dataset.theme}
function refreshTop(){
  const el=$('#topStats');if(!el)return;
  const m=minsOn(dayKey()),due=kDue().length+wdDue().length;
  el.innerHTML=`<a class="ts" href="#record" title="Minutes of focus today">${ICON.timer}<b class="tnum">${m}</b><small>min</small><span class="sr">of focus today</span></a>${due?`<a class="ts" href="#words" title="Reviews due">${ICON.redo}<b class="tnum">${due}</b><span class="sr">reviews due</span></a>`:''}`;
}
let sheetEl=null;
function closeSheet(){if(sheetEl){sheetEl.remove();sheetEl=null}}
function showSheet(html){closeSheet();sheetEl=document.createElement('div');sheetEl.className='sheet-root';sheetEl.innerHTML=`<div class="sheet-back" data-sheet="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shH">${html}</div>`;document.body.appendChild(sheetEl);const b=sheetEl.querySelector('.btn.primary');if(b)b.focus()}
let toastT=null;
function toast(msg){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2800)}
const trSpan=s=>prefs.tr==='off'?'':`<span class="tr">${esc(tr(s))}</span>`;
const fmtDate=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});

/* ───────────── Sit: today's sitting ───────────── */
// The planner samples known kurals. Keep that exact selection until the learner
// starts, so the chapter in the preview is the chapter they actually read.
let displayedPlan=null,dueTimer=null;
function nextReviewNote(){
  const t=nextDueAt();if(!Number.isFinite(t))return '';
  const next=new Date(t),today=new Date(),tomorrow=new Date();
  tomorrow.setDate(today.getDate()+1);
  const day=dayKey(next)===dayKey(today)?'today':dayKey(next)===dayKey(tomorrow)?'tomorrow':'on '+fmtDate(t);
  const time=next.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  return `<p class="muted small next-review">${ICON.redo} Next review ${day} at <time datetime="${next.toISOString()}">${time}</time></p>`;
}
// Wake the sitting page only when an item changes from scheduled to due, or
// the day rolls over. Never replace a drill or an input the learner is using.
function scheduleSitRefresh(){
  clearTimeout(dueTimer);
  if(view!=='sit')return;
  const midnight=new Date().setHours(24,0,0,0);
  const wake=Math.min(midnight,nextDueAt(true));
  dueTimer=setTimeout(()=>{
    if(SES||view!=='sit')return;
    const open=$('.focus-plan')?.open;
    rerender();
    if(open)$('.focus-plan').open=true;
  },Math.max(0,wake-Date.now())+100);
}
function previewText(p){
  if(!p)return '';
  if(p.kind==='kural'||p.kind==='worked'||p.id==='s5'){
    const K=kuralAt(p.n||1);
    return `<a class="preview-verse" href="#kural-${K.n}" aria-label="Read Kural ${K.n}"><span lang="ta">${kLinesHTML(K)}</span></a>`;
  }
  const examples=p.kind==='pattern'
    ?PLESSONS.find(x=>x.id===p.id).ids.slice(0,2).map(id=>PBY[id].ex[0][0])
    :{s1:['அ','ஆ'],s2:['க்','ங்','ய்'],s3:['க','கா','கி'],s4:['ல','ள','ழ']}[p.id];
  const pairs=examples.map((t,i)=>{
    const guide=p.id==='s1'?['short','long'][i]:null;
    const sub=prefs.tr==='off'?'':prefs.tr==='iso'||p.id==='s4'?isoWord(t):spokenWord(t);
    return `<span class="sample"><span lang="ta">${esc(t)}</span><small>${[sub,guide].filter(Boolean).map(esc).join(' · ')}</small>
      <button type="button" class="spk" data-say="${esc(t)}" aria-label="Hear ${esc(t)}">${SPK}</button></span>`;
  }).join('');
  return `<div class="samples${p.kind==='pattern'?' forms':''}">${pairs}</div>`;
}
function lessonPreview(plan){
  const p=plan.pearl,I=pearlInfo(p);
  if(!p)return `<div class="preview"><p class="preview-label">${ta('பயிற்சி')} · Review</p>
    <h2 id="sitH">Recall and recite</h2><p>${esc(plan.target)}.</p>
    <a class="preview-link" href="#words">Your words ${ICON.arrow}</a></div>`;
  const sound=SOUND_LESSONS.find(s=>s.id===p.id);
  const description=sound?sound.d:p.kind==='pattern'?'Notice how these words change the meaning of a line.':
    p.kind==='worked'?'Read the couplet, then explore it word by word.':`Chapter ${p.c||kuralAt(p.n).ch} · ${I.sub}`;
  return `<div class="preview">
    <svg class="preview-flower" aria-hidden="true"><use href="#flower"/></svg>
    <a class="preview-label" href="#path">Stage ${I.stage} · ${esc(STAGES[I.stage-1].title)} ${ICON.arrow}</a>
    <h2 id="sitH">${esc(I.title)}</h2>
    <p>${taWrap(description)}</p>
    ${previewText(p)}
    <button class="preview-link" type="button" data-study='${esc(JSON.stringify(p))}'>Study just this lesson ${ICON.arrow}</button>
  </div>`;
}
function sittingOptions(plan){
  const L=plan.lens;
  const step=(label,what,min)=>`<li><b>${label}</b><span>${what}</span><span class="tnum">${min?min+' min':''}</span></li>`;
  return `<div class="sit-options">
    <h2>Sitting length</h2>
    <div class="lengths" role="group" aria-label="Approximate sitting length">
      ${Object.entries(LENS).map(([key,lens])=>`<button type="button" data-len="${key}" aria-pressed="${plan.lenKey===key}">${esc(lens.label)}<span class="tnum">${lens.minutes} min</span></button>`).join('')}
    </div>
    <ol class="protocol">
      ${step('Settle','Slow breathing',L.breath)}
      ${step('Gather in','Set one target')}
      ${step('Focus',plan.pearl?'Work on the lesson':'Review and recite',L.focus)}
      ${step('Teach back','Recall from memory',L.teach)}
      ${step('Rest','No new input',L.rest)}
    </ol>
    <button type="button" class="btn primary big begin" data-sit="${plan.lenKey}">${ICON.sit} Begin the sitting</button>
  </div>`;
}
function practiceRow(icon,title,desc,action){
  const tag=action.startsWith('#')?'a':'button',attr=tag==='a'?`href="${action}"`:`type="button" ${action}`;
  return `<${tag} class="practice-row" ${attr}>${icon}<span><b>${esc(title)}</b><small>${esc(desc)}</small></span>${ICON.arrow}</${tag}>`;
}
function returnReading(){
  const last=kuralAt(prefs.lastRead),K=last||kuralAt(1);
  return `<section class="reading"><h2>${last?'Continue reading':'The opening couplet'}</h2>
    <a class="reading-link" href="#kural-${K.n}">
      <span class="reading-caption">Kural ${K.n} · ${ta(chapterAt(K.ch).ta)} ${ICON.arrow}</span>
      <span class="reading-text" lang="ta">${kLinesHTML(K)}</span>
      ${prefs.tr==='off'?'':`<span class="tr">${kGuideHTML(K)}</span>`}
    </a></section>`;
}
function renderSit(){
  const len=Object.hasOwn(LENS,prefs.len)?prefs.len:'std';
  const plan=displayedPlan=planSitting(len),din=auditDueIn(),week=weekLog(7);
  const ks=kDue().length,ws=wdDue().length,sounds=soundDue().length;
  const due=[ks?ks+' kural'+(ks===1?'':'s'):'',ws?ws+' word'+(ws===1?'':'s'):''].filter(Boolean).join(' and ');
  const date=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
  const first=plan.pearl?.id==='s1'&&!prefs.welcomed&&!s1Done();
  app.innerHTML=`
  <header class="sit-head">
    <div><p class="eyebrow">${ta('அமர்வு')} · ${esc(date)}</p><h1>Today's sitting</h1></div>
    <a class="method-link" href="#method" aria-label="How it works">${ICON.book}<span>How it works</span></a>
  </header>
  ${auditHold()?`<div class="note-card">${ICON.lock}<div><b>New material is paused until ${fmtDate(lastAudit().t+7*DAY)}.</b><p class="small">Review and recite what you know, or <a href="#record">lift the pause</a>.</p></div></div>`:''}
  ${due?`<div class="due-now">${ICON.redo}<span><b>Ready for review</b> ${esc(due)}</span><button type="button" class="btn" data-act="review">Review now</button></div>`:''}
  <section class="sitting" aria-labelledby="sitH">
    ${lessonPreview(plan)}
    ${sittingOptions(plan)}
    <details class="focus-plan">
      <summary>Inside your ${plan.lens.focus}-minute focus block ${ICON.down}</summary>
      <p class="muted small">After settling, write a target in your own words. Try “${esc(plan.target)}”.${plan.lens.focus>=30?' Pause to reflect every 15 minutes.':''}</p>
      ${planListHTML(plan)}
    </details>
  </section>
  ${plan.pearl===state.pick?`<p class="starting-point">You chose this lesson. <button type="button" class="linkbtn" data-auto-lesson>Return to the suggested lesson</button></p>`:
    first?`<p class="starting-point">Already read Tamil? <button type="button" class="linkbtn" data-welcome="read">Start with worked kurals</button></p>`:''}
  <div class="sit-below">
    <section><h2>More practice</h2>
      ${due?'':nextReviewNote()}
      ${practiceRow(ICON.mic,'Pronunciation lab',sounds?sounds+' sound'+(sounds===1?'':'s')+' due':'Practise rhythm and record your voice','data-act="lab"')}
      ${missKeys().length&&!due?practiceRow(ICON.redo,'Try missed questions','Revisit up to three questions','data-act="review"'):''}
      ${practiceRow(ICON.path,'Learning path','Choose a lesson or change stages','#path')}
      ${curStage()===1?practiceRow(ICON.book,'Tamil script chart','Vowels, consonants and combinations','#letters'):practiceRow(ICON.leaf,'The whole Kural','Search all 1,330 couplets','#kural')}
      ${din==null?'':practiceRow(ICON.target,din<=0?'Your audit is due':'Next audit in '+din+' day'+(din===1?'':'s'),'A closed-book check every four weeks','data-audit="1"')}
    </section>
    ${returnReading()}
  </div>
  ${week.f?`<section class="sec"><p class="eyebrow">This week</p><h2>The four strands</h2>${strandBarsHTML(week,'This week by strand')}</section>`:''}`;
}

/* ───────────── Path: four stages ───────────── */
function nodeRow(x,nextId){
  const P=x.kind==='worked'?{kind:'worked',n:x.n,id:x.id}:x.kind==='pattern'?{kind:'pattern',id:x.id}:{kind:'sound',id:x.id};
  const done=nodeDone(x.id),skip=(state.done[x.id]||{}).skip,next=nextId===P.id,I=pearlInfo(P);
  const desc=x.kind==='sound'?SOUND_LESSONS.find(s=>s.id===x.id).d:x.kind==='pattern'?PLESSONS.find(p=>p.id===x.id).ids.map(id=>PBY[id].form).join('   '):esc(chapterAt(Math.ceil(x.n/10)).ta)+' · '+fadeLabel(fadeOf(x.n));
  const ic=x.kind==='sound'?`<span class="b-letter" lang="ta">அ</span>`:x.kind==='pattern'?ICON.star:ICON.leaf;
  return `<li class="pnode2${done?' done':''}${next?' next':''}"><span class="pn-ic">${done?ICON.check:ic}</span>
    <span class="pn-t">${x.kind==='worked'?`<a href="#k${x.n}"><b>${esc(I.title)}</b></a>`:`<b>${esc(I.title)}</b>`}<small${x.kind==='pattern'?' lang="ta"':''}>${x.kind==='pattern'?esc(desc):desc}</small>${skip?'<small class="muted">Skipped</small>':''}${next?'<small class="pn-next">Next pearl</small>':''}</span>
    <span class="pn-acts"><button type="button" class="btn small" data-study='${esc(JSON.stringify(P))}'>Study now</button>${!done&&!next?`<button type="button" class="btn small ghost" data-pick='${esc(JSON.stringify(P))}'>Make next</button>`:''}</span></li>`;
}
// a finished stage folds its lessons away; they stay one tap from review
function renderPath(){
  const nextId=nextPearl()?.id;
  const nodesHTML=(xs,folded)=>{
    const list=`<ol class="pnodes">${xs.map(x=>nodeRow(x,nextId)).join('')}</ol>`;
    return folded?`<details class="stg-more"><summary>All ${xs.length} lessons, to study again</summary>${list}</details>`:list;
  };
  const st=curStage(),known=kKnown().length,s1=SOUND_LESSONS.filter(s=>nodeDone(s.id)).length,s2=S2_SEQ.filter(x=>nodeDone(x.id)).length,c=ancCh();
  const head=(S,status,extra)=>`<div class="stg-h"><span class="stg-n">${S.n}</span><div><p class="eyebrow">Stage ${S.n} · ${ta(S.ta)} · ${esc(S.lever)}</p><h2>${esc(S.title)}</h2></div><span class="stg-st muted small">${status}</span></div><p class="stg-why">${esc(S.why)}</p>${extra||''}`;
  app.innerHTML=`
  <header class="l-head"><p class="eyebrow">${ta('வழி')} · The path</p><h1>Four stages, one idea at a time</h1>
    <p class="lede">From the sounds of the script to reading the Kural without translation. Each sitting takes the next pearl from here; you can choose a different one, or study any of them now.</p></header>
  <section class="stg${st===1?' cur':''}">${head(STAGES[0],`${s1} of ${SOUND_LESSONS.length}`,`<p class="small"><a href="#letters">The script chart</a> · ${s1<SOUND_LESSONS.length?`<button type="button" class="linkbtn" data-skip="1">I can read Tamil already: skip this stage</button>`:SOUND_LESSONS.some(s=>(state.done[s.id]||{}).skip)?`<button type="button" class="linkbtn" data-unskip="1">Undo the skip</button>`:''}</p>`)}
    ${nodesHTML(SOUND_LESSONS.map(s=>({kind:'sound',id:s.id})),s1===SOUND_LESSONS.length)}
    <div class="panel" style="margin-top:12px"><b>Pronunciation lab</b><p class="small muted">Produce, don't just recognise: beat drills for long vowels and double consonants, the ல → ள → ழ ladder, and recording yourself against the model (kept on this device). Self-ratings come back spaced, like words.</p>
      <button type="button" class="btn" data-act="lab">${ICON.mic} Open the lab${soundDue().length?` · ${soundDue().length} sounds due`:''}</button></div></section>
  <section class="stg${st===2?' cur':''}">${head(STAGES[1],`${s2} of ${S2_SEQ.length}`,s2<S2_SEQ.length?`<p class="small"><button type="button" class="linkbtn" data-skip="2">I know these: go straight to the whole Kural</button></p>`:S2_SEQ.some(x=>(state.done[x.id]||{}).skip)?`<p class="small"><button type="button" class="linkbtn" data-unskip="2">Undo the skip</button></p>`:'')}
    ${nodesHTML(S2_SEQ,s2===S2_SEQ.length)}</section>
  <section class="stg${st===3?' cur':''}">${head(STAGES[2],`${kCount()[2]+kCount()[3]+kCount()[4]} kurals tested`)}
    <div class="lib-anc">${anchorCardHTML()}</div>
    ${c?`<div class="anc-ks">${chKurals(c).map(n=>`<a class="anc-k p${kStage(n)}" href="#kural-${n}" title="${PHASE[kStage(n)]}"><span class="tnum">${n}</span><small>${PHASE[kStage(n)]}</small></a>`).join('')}</div>
      <p class="small"><a href="#kural">Choose another chapter</a>. When this one is tested through, the next sitting suggests one with familiar words.</p>
      <div class="actions"><button type="button" class="btn" data-chstudy="${c}">Study this chapter in order · first 3 kurals</button></div>`:''}
    ${pipKey()}</section>
  <section class="stg${st===4?' cur':''}${s4Open()?'':' locked'}">${head(STAGES[3],s4Open()?'Open':`${known} of 20 kurals internalised`)}
    ${s4Open()?`<label class="set-row sw" for="setTaOnly"><div><b>Tamil only</b><p class="muted small">Hide English translations in exercises and reading. Explain in Tamil; use your own words when one is missing.</p></div><input type="checkbox" id="setTaOnly"${prefs.taOnly?' checked':''}></label>
      <p class="small muted">Sittings already give a quarter of their time to fluency: known kurals only, recited faster.</p>`
      :`<p class="small muted">${ICON.lock} Opens when twenty kurals have passed their first spaced recall.</p>`}</section>`;
}

/* ───────────── Words ───────────── */
const glossDrafts=new Map(),removedWords=new Set();
let wordQuery='',familyQuery='',familyLimit=60;
function clearDrafts(){
  readingDrafts.clear();keepChoices.clear();keepDrafts.clear();glossDrafts.clear();removedWords.clear();
  wordQuery=familyQuery='';familyLimit=60;
}
function wordRow(id){
  const w=state.wd[id],ta=esc(w.ta),key=esc(id);
  const source=w.n?`<a class="small" href="#kural-${w.n}">Kural ${w.n}</a>`:'';
  const remove=`<button type="button" class="icon" data-wdel="${key}" aria-label="Remove ${ta}">${ICON.x}</button>`;
  const search=esc([w.ta,w.g,spokenWord(w.ta),isoWord(w.ta)].join(' ').normalize('NFC').toLowerCase());
  const attrs=`id="deck-${key}" data-q="${search}"`;
  if(w.x)return `<div class="word-undo" ${attrs}><span role="status">Removed <b lang="ta">${ta}</b></span>
    <button type="button" class="linkbtn" data-wundo="${key}" aria-label="Undo removal of ${ta}">Undo</button></div>`;
  if(!w.g||glossDrafts.has(id)){
    const draft=glossDrafts.get(id)??w.g??'';
    return `<form class="ask-row gl-row" data-gloss="${key}" ${attrs}>
      <label for="gl-${key}"><span class="gl-ta" lang="ta">${ta}</span><span class="sr"> meaning</span></label>${source}
      <input id="gl-${key}" type="text" autocomplete="off" placeholder="It means…" value="${esc(draft)}" required>
      <div class="gl-actions"><button class="btn small" type="submit">Save</button>
      ${w.g?`<button type="button" class="linkbtn small" data-wcancel="${key}">Cancel</button>`:remove}</div></form>`;
  }
  return `<div class="wl" ${attrs}><div class="wl-main"><span class="wl-ta" lang="ta">${ta}</span>${trSpan(w.ta)}</div>
    <div class="wl-en">${esc(w.g)} ${source}</div>
    <div class="wl-progress"><span class="smeter" role="img" aria-label="Strength ${w.b||0} of 8">${[1,2,3,4,5,6,7,8].map(i=>`<i${i<=(w.b||0)?' class="on"':''}></i>`).join('')}</span>
      ${(w.d||0)<=Date.now()?'<span class="due">Due</span>':''}</div>
    <div class="gl-actions"><button type="button" class="linkbtn small" data-wedit="${key}" aria-label="Edit meaning of ${ta}">Edit</button>${remove}</div></div>`;
}
function renderWords(){
  const live=wdLive().filter(id=>!state.wd[id].pat),due=wdDue().length,pats=PATTERNS.filter(P=>state.wd['p:'+P.id]&&!state.wd['p:'+P.id].x);
  const rows=Object.keys(state.wd).filter(id=>!state.wd[id].pat&&(!state.wd[id].x||removedWords.has(id)));
  const todo=rows.filter(id=>!state.wd[id].g),deck=rows.filter(id=>state.wd[id].g).sort((a,b)=>(state.wd[a].b||0)-(state.wd[b].b||0));
  app.innerHTML=`
  <header class="l-head"><p class="eyebrow">${ta('சொல்')} · Words</p><h1>Your words</h1>
    <p class="lede">Keep words from each kural, write what they mean and practise them as they come up for review.</p></header>
  <div class="stats"><div class="stat"><span class="num tnum">${live.filter(id=>state.wd[id].g).length}</span><span class="lab">words with your gloss</span></div><div class="stat"><span class="num tnum">${due}</span><span class="lab">due for review</span></div><div class="stat"><span class="num tnum">${pats.length}<small>/${PATTERNS.length}</small></span><span class="lab">patterns learned</span></div></div>
  ${due||kDue().length?`<div class="actions" style="margin-top:16px"><button type="button" class="btn primary" data-act="review">${ICON.redo} Review what is due</button></div>`:''}
  ${todo.length?`<section class="sec"><p class="eyebrow">To gloss</p><h2>Words you marked while reading</h2><p class="gram-b">Write what each word means. Open its kural if you need the context.</p>
    ${todo.map(wordRow).join('')}</section>`:''}
  <section class="sec"><p class="eyebrow">${ta('சொற்கள்')} · Your deck</p><h2>Words in review</h2>
    ${deck.length?`<div class="ask-row" style="max-width:420px"><label class="sr" for="wordsQ">Search your words</label><input id="wordsQ" type="search" placeholder="Search in Tamil or English" autocomplete="off" value="${esc(wordQuery)}"></div>
      <div class="wl-g">${deck.map(wordRow).join('')}</div><p class="muted" id="wordsNone" hidden>No words match.</p>`
      :`<div class="panel"><p>Keep a word from a <a href="#kural-${kuralAt(prefs.lastRead)?.n||1}">kural</a> and write its meaning to start your deck.</p></div>`}</section>
  <section class="sec"><p class="eyebrow">${ta('அடிப்படை')} · Building blocks</p><h2>The patterns that recur</h2>
    <p class="gram-b">Most feet of the Kural occur only once, but its endings and small words come back again and again. These are the commonest, with how often their commonest forms occur.</p>
    ${PLESSONS.map(PL=>`<div class="pl-group"><h3>${esc(PL.title)} <span class="muted small" lang="ta">${esc(PL.ta)}</span></h3>${PL.ids.map(id=>{const P=PBY[id],on=!!(state.wd['p:'+id]&&!state.wd['p:'+id].x);
      return `<details class="pat-d${on?' on':''}"><summary><span class="pat-form" lang="ta">${esc(P.form)}</span><span>${esc(P.name)}</span><span class="muted small tnum">${patternCount(id)}×</span>${on?`<span class="kst s3">${CHECK}<span>learned</span></span>`:''}</summary><p>${taWrap(P.body)}</p><div class="say-list">${P.ex.map(([w,n,g])=>`<div class="say-row"><span class="sw" lang="ta">${esc(w)}</span><span class="sg">${esc(g)} <a class="muted" href="#kural-${n}">· Kural ${n}</a></span><button type="button" class="icon spk" data-say="${esc(w)}" aria-label="Hear ${esc(w)}">${SPK}</button></div>`).join('')}</div></details>`}).join('')}</div>`).join('')}</section>
  <section class="sec"><p class="eyebrow">${ta('வேர்')} · Families</p><h2>How one root branches</h2>
    <p class="gram-b">Type the start of a word in Tamil, such as <span lang="ta">கல்</span> or <span lang="ta">அற</span>, to see every foot of the Kural that begins with it. Grouping a word with its relatives makes all of them easier to hold.</p>
    <div class="ask-row" style="max-width:420px"><label class="sr" for="famQ">Start of a word, in Tamil</label><input id="famQ" type="search" placeholder="கல்" autocomplete="off" lang="ta" value="${esc(familyQuery)}"></div><div id="famOut" class="fam"></div></section>`;
  filterWords(wordQuery);
  if(familyQuery)famSearch(familyQuery);
}
function filterWords(q){
  wordQuery=q;
  const key=q.trim().normalize('NFC').toLowerCase();let any=false;
  $$('.wl-g [data-q]').forEach(r=>{const on=!key||r.dataset.q.includes(key);r.hidden=!on;if(on)any=true});
  const n=$('#wordsNone');if(n)n.hidden=any;
}
function famSearch(q){
  const out=$('#famOut');if(!out)return;
  const key=taKey(q);
  if(!key){out.textContent=q.trim()?'Enter the beginning of a word in Tamil.':'';return}
  const hits=[...kFreq()].filter(([w])=>w.startsWith(key)).sort((a,b)=>b[1]-a[1]);
  const page=hits.slice(0,familyLimit);
  out.innerHTML=hits.length?`<p class="muted small">${hits.length} different feet begin with <span lang="ta">${esc(key)}</span>, ${hits.reduce((a,x)=>a+x[1],0)} times in all.</p>
    <div class="fam-l">${page.map(([w,c])=>`<a class="fam-w" href="#kural-${firstKural.get(w)}"><span lang="ta">${esc(w)}</span><small class="tnum">${c}×</small></a>`).join('')}</div>
    ${hits.length>page.length?`<button type="button" class="btn small" id="moreFamily">Show ${Math.min(60,hits.length-page.length)} more</button>`:''}`:`<p class="muted small">No foot of the Kural begins with <span lang="ta">${esc(key)}</span>.</p>`;
}
function focusWord(id){
  const row=document.getElementById('deck-'+id);
  const control=row&&!row.hidden&&$('input,button',row);
  (control||$('#wordsQ')||app).focus({preventScroll:true});
}
function changeWord(b){
  const {wdel,wundo,wedit,wcancel}=b.dataset;
  const id=wdel||wundo||wedit||wcancel,w=state.wd[id];if(!w)return;
  if(wdel){wdRemove(id);removedWords.add(id)}
  if(wundo){delete w.x;w.t=Date.now();persist();removedWords.delete(id)}
  if(wedit)glossDrafts.set(id,w.g);
  if(wcancel)glossDrafts.delete(id);
  rerender();focusWord(id);
}
function saveGloss(form){
  const id=form.dataset.gloss,field=$('input',form),text=field.value.trim(),w=state.wd[id];
  if(!text){field.focus();toast('Write a meaning first.');return}
  if(!w||w.x)return;
  const isNew=!w.g;
  if(isNew)w.d=Date.now()+20*60e3;
  w.g=text;w.t=Date.now();glossDrafts.delete(id);persist();rerender();
  const next=isNew&&$('.sec > .gl-row input');
  if(next)next.focus({preventScroll:true});
  else focusWord(id);
  toast(isNew?'Saved for review.':'Meaning updated.');
}
/* ───────────── Record ───────────── */
function sitCal(){
  const cells=[],d=new Date();d.setDate(d.getDate()-34);
  for(let i=0;i<35;i++){const k=dayKey(d),x=logOn(k),m=Math.round(x.f/60);cells.push(`<span class="cal-c ${x.n?'met':m?'some':''}${i===34?' today':''}" title="${d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}: ${x.n?x.n+' sitting'+(x.n>1?'s':'')+', ':''}${m} min"></span>`);d.setDate(d.getDate()+1)}
  return `<div class="cal" role="img" aria-label="Sittings over the last five weeks">${cells.join('')}</div><div class="cal-key small muted"><span><i class="cal-c met"></i>A sitting</span><span><i class="cal-c some"></i>Some study</span><span><i class="cal-c"></i>None</span></div>`;
}
let resetAsk=false;
let pendingBackup=null;
function restorePreview(){
  if(!pendingBackup)return '';
  const {name,data}=pendingBackup;
  const words=Object.values(data.wd).filter(x=>!x.x&&!x.pat).length;
  const kurals=Object.values(data.kr).filter(x=>x.p).length;
  const saved=Object.values(data.saved).filter(x=>x.on).length;
  let count=0;
  for(const day of Object.values(data.log))for(const x of Object.values(day))count+=x.n||0;
  return `<h3>Restore this backup?</h3><p class="small">${esc(name)}</p>
    <p>${count} sittings · ${kurals} kurals started · ${words} words · ${saved} bookmarks</p>
    <p class="small">This replaces your current progress${remote?' on all synced devices':' in this browser'}. Download your current backup first if you want to keep both.</p>
    <div class="actions"><button type="button" class="btn" data-act="restore-cancel">Cancel</button>
      <button type="button" class="btn danger" data-act="restore-confirm">Replace progress</button></div>`;
}
async function previewBackup(input){
  const file=input.files[0];if(!file)return;
  input.value='';input.disabled=true;
  const box=$('#restoreReview');pendingBackup=null;
  box.textContent='Checking the backup…';
  try{
    const text=await file.text();
    if(!box.isConnected)return;
    const data=/^tirumantira-vazhi/i.test(file.name)?null:readBackup(text);
    if(!data)throw new Error('Invalid backup');
    pendingBackup={name:file.name,data};
    box.innerHTML=restorePreview();box.focus();
  }catch{
    box.textContent='This file could not be read as a Kural Vazhi backup. Your progress is unchanged.';
    box.focus();
  }finally{input.disabled=false}
}
function finishRestore(){
  if(!pendingBackup)return;
  if(!replaceProgress(pendingBackup.data)){
    toast('Could not save the backup. Your previous progress is unchanged.');return;
  }
  pendingBackup=null;resetAsk=false;
  rerender();toast('Backup restored.');
}
function renderRecord(){
  let sits=0,secs=0,w=0;for(const d in state.log){const x=logOn(d);sits+=x.n;secs+=x.f;w+=x.w}
  const cnt=kCount(),auds=Object.values(state.aud).filter(Boolean).sort((a,b)=>b.t-a.t),din=auditDueIn(),la=lastAudit();
  const tog=(id,key,lab,d)=>`<label class="set-row sw" for="${id}"><div><b>${lab}</b><p class="muted small">${d}</p></div><input type="checkbox" id="${id}" data-pref="${key}"${prefs[key]?' checked':''}></label>`;
  app.innerHTML=`
  <header class="l-head"><p class="eyebrow">${ta('பதிவு')} · Record</p><h1>What you have done</h1>
    <p class="lede">Honest measures only: time actually spent in focus, how each kural is holding up, and what the audits show. No streaks to protect.</p></header>
  <div class="stats six">
    <div class="stat"><span class="num tnum">${sits}</span><span class="lab">sittings</span></div>
    <div class="stat"><span class="num tnum">${(secs/3600).toFixed(1)}</span><span class="lab">hours of focus</span></div>
    <div class="stat"><span class="num tnum">${sits?(w/sits).toFixed(1):'–'}</span><span class="lab">returns per sitting</span></div>
    <div class="stat"><span class="num tnum">${cnt[4]}</span><span class="lab">kurals assimilated</span></div>
    <div class="stat"><span class="num tnum">${cnt[3]}</span><span class="lab">internalising</span></div>
    <div class="stat"><span class="num tnum">${wdLive().filter(id=>state.wd[id].g&&!state.wd[id].pat).length}</span><span class="lab">words in review</span></div>
  </div>
  <section class="sec"><p class="eyebrow">Pronunciation</p><h2>Your sounds</h2>
    ${PRON_REC.map(s=>{const o=state.snd[s.sid];return `<div class="aud-row"><span>${esc(s.name)}</span><span class="smeter" role="img" aria-label="Strength ${o?o.b||0:0} of 8">${[1,2,3,4,5,6,7,8].map(i=>`<i${o&&i<=(o.b||0)?' class="on"':''}></i>`).join('')}</span><span class="small">${o?(o.d<=Date.now()?'Due':'Next '+fmtDate(o.d)):'Not started'}</span></div>`}).join('')}
    <div class="actions"><button type="button" class="btn" data-act="lab">${ICON.mic} Pronunciation lab</button></div>
    ${Object.keys(state.acc||{}).length?`<p class="small muted">What went wrong, by your tags: ${Object.entries(state.acc).sort((a,b)=>b[1].n-a[1].n).map(([k,v])=>`${esc(k)} ×${v.n}`).join(' · ')}</p>`:''}
    ${tog('setNoGuide','noGuide','Hide the guide until after you try','In the lab, the English gloss stays hidden until you reveal it, so spelling cannot pull your accent.')}</section>
  <section class="sec"><p class="eyebrow">This week</p><h2>The four strands</h2>${strandBarsHTML(weekLog(7),'This week by strand')}
    <p class="gram-b small">${STRANDS.map(s=>`<b>${esc(s.name)}</b> (${esc(s.vk)}): ${esc(s.d)}`).join(' ')}</p></section>
  <section class="sec"><p class="eyebrow">Consistency</p><h2>Last five weeks</h2>${sitCal()}</section>
  <section class="sec"><p class="eyebrow">Assimilation</p><h2>Where your kurals stand</h2>
    <div class="phase-bar" role="img" aria-label="${[1,2,3,4].map(s=>cnt[s]+' '+PHASE[s].toLowerCase()).join(', ')}">${[1,2,3,4].map(s=>`<div class="ph p${s}" style="flex:${cnt[s]||0}"></div>`).join('')}</div>
    <div class="ph-key small">${[1,2,3,4].map(s=>`<span><i class="p${s}"></i>${PHASE[s]} <b class="tnum">${cnt[s]}</b></span>`).join('')}</div>
    <p class="gram-b small">Heard: listened to and shadowed. Tested: tried and recalled once. Internalising: coming back on a spaced schedule. Assimilated: has survived five spaced recalls, the last after two weeks or more.</p></section>
  <section class="sec"><p class="eyebrow">Audits</p><h2>${din==null?'Your first audit comes four weeks after your first sitting':din<=0?'An audit is due':`Next audit in ${din} day${din===1?'':'s'}`}</h2>
    ${auditHold()?`<div class="note-card">${ICON.lock}<div><b>New material is paused until ${fmtDate(la.t+7*DAY)}.</b><p class="small">Sittings review what you have until then.</p><button type="button" class="btn small" data-lift="1">Lift the pause</button></div></div>`:''}
    ${auds.length?`<div class="aud-hist">${auds.map(a=>`<div class="aud-row"><span>${fmtDate(a.t)}</span><span class="kst ${a.pass?'s3':'s1'}">${a.pass?'Passed':'Gaps'}</span><span class="small">recall ${a.recall}%${a.cov!=null?` · unseen chapter ${a.cov}%`:''}</span></div>`).join('')}</div>`:''}
    <div class="actions"><button type="button" class="btn${din!=null&&din<=0?' primary':''}" data-audit="1">${ICON.target} Take the audit now</button></div></section>
  <section class="sec"><p class="eyebrow">Settings</p><h2>Make it yours</h2>
    <div class="set">
      <div class="set-row"><div><b>Sitting length</b><p class="muted small">The default on the Sit page.</p></div><div class="seg" role="group" aria-label="Sitting length">${Object.keys(LENS).map(k=>`<button type="button" data-len="${k}" aria-pressed="${prefs.len===k}">${esc(LENS[k].label)}</button>`).join('')}</div></div>
      <div class="set-row"><div><b>Breathing</b><p class="muted small">The count used while settling.</p></div><div class="seg" role="group" aria-label="Breathing pattern">${Object.keys(BREATHS).map(k=>`<button type="button" data-breath="${k}" aria-pressed="${prefs.breath===k}">${esc(BREATHS[k].label)}</button>`).join('')}</div></div>
      <div class="set-row"><div><b>Reading guide</b><p class="muted small">How Tamil is spelled out in English letters.</p></div><div>${segHTML()}</div></div>
      <div class="set-row"><div><b>Theme</b><p class="muted small">Auto follows your device.</p></div><div class="seg" role="group" aria-label="Theme">${[['auto','Auto'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button type="button" data-theme="${k}" aria-pressed="${(prefs.theme||'auto')===k}">${l}</button>`).join('')}</div></div>
      ${tog('setHide','hideEn','Try before translations','In chapter pages, English stays hidden until you ask for it.')}
      ${tog('setTaOnly','taOnly','Tamil-only kurals','Hide English couplet translations in reading and practice. Instructions and word notes stay bilingual.')}
      ${tog('setAi','aiFree','Study without Claude','Turn off Claude tutoring, voice and dictation. Account sync, when available, stays on.')}
      ${tog('setSfx','sfx','Sounds','A soft tone for answers and a bell at the start and end of rest.')}
      ${tog('setAuto','auto','Play Tamil automatically','When a voice is available.')}
      <div class="set-row"><div><b>Backup</b><p class="muted small">Includes your progress, words and bookmarks. Your written readings and settings stay on this device.</p></div>
        <div class="actions"><button type="button" class="btn" data-act="export">Download backup</button><button type="button" class="btn ghost" data-act="restore">Restore…</button><input id="impFile" type="file" accept=".json,application/json" hidden></div></div>
      <div id="restoreReview" tabindex="-1" role="status">${restorePreview()}</div>
      <div class="set-row"><div><b>Reset progress</b><p class="muted small">Clears kurals, bookmarks, words, sittings and audits${remote?' on synced devices':' in this browser'}. Also erases written readings on this device.</p></div>
        <div class="actions">${resetAsk?`<span class="small">Erase everything?</span><button type="button" class="btn danger" data-act="reset-yes">Erase</button><button type="button" class="btn ghost" data-act="reset-no">Keep it</button>`:`<button type="button" class="btn ghost" data-act="reset">Reset…</button>`}</div></div>
    </div></section>`;
}

/* ───────────── Method: what each step is for ───────────── */
function renderMethod(){
  const sec=(eb,h,body)=>`<section class="sec"><p class="eyebrow">${eb}</p><h2>${h}</h2>${body}</section>`;
  app.innerHTML=`
  <header class="l-head"><p class="eyebrow">How it works</p><h1>Swami Vivekananda's way of learning, applied to the Kural</h1>
    <p class="lede">“The very essence of education is concentration of mind, not the collecting of facts.” This app follows the method as set out in your document: build the instrument first, then let knowledge be uncovered rather than poured in, with the modern guardrails that make it work.</p></header>
  ${sec('First the instrument','Body, breath, attention',`<p class="gram-b">Every sitting starts by settling: upright and unstrained, then a few minutes of slow breathing, about six breaths a minute. Then the mind is gathered in (பிரத்தியாகாரம்): the phone goes elsewhere and one target is written down. During the focus block a <b>Back</b> button counts each time you notice your mind wandered and return. That return is the exercise itself, and it is never held against you.</p>
    <p class="gram-b">Concentration is paired with detachment. When the time is up you stop, even mid-thought, and rest for ten or more minutes with no input at all: the quiet that lets the day's learning settle, and lets a stuck idea come loose.</p>`)}
  ${sec('Hear, test, live with it','The cycle every kural goes through',`<p class="gram-b"><b>Shravana</b>, attentive hearing: you listen to a kural and shadow it aloud five or six times. <b>Manana</b>, testing it with reason: you guess its meaning before you see a translation, rebuild it from memory, and check. <b>Nididhyasana</b>, deep internalising: it comes back on a spaced schedule, a day later, then two, four, eight and more, until it has survived five spaced recalls.</p>`)}
  ${sec('One idea at a time','The pearl and the anchor',`<p class="gram-b">“Take up one idea.” Like the oyster that catches one raindrop and dives to make a pearl, each sitting works on one new thing, and the whole Kural is taken one chapter at a time, your anchor, until its ten kurals are yours.</p>`)}
  ${sec('Worked examples first','Then the help fades',`<p class="gram-b">A beginner learns best from fully worked examples, so the first kurals are explained word by word. As you go, more of each explanation is held back until you have tried it yourself, and if you already read Tamil you can skip ahead: help that experts do not need gets in their way.</p>`)}
  ${sec('Ear and voice before meaning','Gross to subtle',`<p class="gram-b">The path starts with the sounds of the script, heard in Kural words, with the pairs Tamil keeps apart (ல ள ழ, ர ற, long and short vowels) heard in more than one voice where your device allows.</p>`)}
  ${sec('What recurs, first','The commonest patterns',`<p class="gram-b">Most feet of the Kural occur once, so learning them by frequency gains little. Its grammar is what recurs: a few dozen endings and small words carry most kurals, and they are taught one at a time, then mixed so you learn to tell them apart.</p>`)}
  ${sec('Four strands','Balanced over the week',`<p class="gram-b">Time is balanced between meaning-focused input (hearing and reading), language-focused study (sounds, words, patterns, recall), your own output (explaining and teaching back) and fluency (known kurals only, faster) — Nation's four strands, aiming at roughly a quarter each over a week, not inside every sitting. The Sit page shows the week's balance, and each plan leans toward the strand that is behind. The Vedantic cycle applies per kural: hear it (Shravana), test it (Manana), then live with it in spaced recall (Nididhyasana).</p>`)}
  ${sec('Claude as friction, not a crutch','The guardrails',`<p class="gram-b">Leaning on AI raises practice scores and lowers what you can do alone. So Claude only comes in after you have tried: it questions your reading instead of translating, gives prompts instead of corrections, and explains a wrong answer only once you have given yours. Turn it off entirely on the Record page for bare-metal sittings; audits never use it.</p>`)}
  ${sec('No self-deception','Audits',`<p class="gram-b">Every four to six weeks, an unaided audit: recall your kurals from their meaning alone, read an unseen chapter and count the feet you do not know, and explain one kural without notes. If it shows gaps, new material pauses for a week while you reinforce what you have.</p>`)}
  ${sec('What it does not claim','The golden mean',`<p class="gram-b">No austerities and no forcing: “All austerities to gain concentration of the mind are a mistake.” Sleep, eat and rest in moderation. And no claim of photographic memory: what transfers from the old disciplines is the conservation of attention, not magic.</p>`)}
  <p class="muted small" style="margin-top:32px">Quotations are Vivekananda's, from the document you supplied, which also gives the research behind each calibration.</p>`;
}

function rememberStart(){
  if(!prefs.welcomed){prefs.welcomed=true;savePrefs()}
}
// once, for someone who used the earlier course
function showRebuilt(){
  prefs.v3seen=true;prefs.welcomed=true;savePrefs();
  showSheet(`<p class="eyebrow">Rebuilt</p><h2 id="shH">Only the Kural now, the Vivekananda way</h2>
    <p class="muted">The everyday-Tamil course is gone. Your kurals and the words you kept came with you, and a copy of the old record is saved. Each day now is one sitting: settle, gather in, one kural, teach it back, rest.</p>
    <div class="actions col"><button type="button" class="btn primary big" data-welcome="read">I can read Tamil: skip the sounds</button><button type="button" class="btn big" data-welcome="sounds">Start with the sounds</button><a class="linkbtn" href="#method" data-sheet="close">How the method works</a></div>`);
}
/* ───────────── router ───────────── */
let view='sit',cur=null,curB=null,curCh=1,curK=null,scrollId=null;
const VIEWS=['sit','path','kural','words','record','method','letters'];
const ALIAS={learn:'sit',practice:'sit',stories:'sit',review:'sit',profile:'record',cards:'words'};
const TAB_OF={lesson:'path',letters:'path',method:'sit',chapter:'kural',kread:'kural'};
function route(){
  let h=location.hash.replace('#','');let m;
  const pv=view,pk=curK;
  clearTimeout(libT);clearTimeout(famSearch._t);removedWords.clear();
  $('#toast')?.classList.remove('show');
  if(SES){endRunApply();closePlayer(true)}
  closeSheet();
  if(ALIAS[h])h=ALIAS[h];
  if(VIEWS.includes(h))view=h;
  else if((m=/^k(\d+)$/.exec(h))&&BY_N[m[1]]){view='lesson';cur=BY_N[m[1]]}
  else if((m=/^ch-(\d+)$/.exec(h))&&chapterAt(m[1])){view='chapter';curCh=+m[1]}
  else if((m=/^kural-(\d+)$/.exec(h))&&kuralAt(m[1])){view='kread';curK=kuralAt(m[1])}
  else view='sit';
  if(view==='kread'&&prefs.lastRead!==curK.n){prefs.lastRead=curK.n;savePrefs()}
  if(brkCtl){brkCtl.abort();brkCtl=null}
  if(aiCtl){aiCtl.abort();aiCtl=null}
  if(typeof askCtl!=='undefined'&&askCtl){askCtl.abort();askCtl=null}
  scrollId=view==='chapter'&&pv==='kread'&&pk&&pk.ch===curCh?'kc-'+pk.n:null;
  if(view==='kural'&&pv==='kread'&&pk&&libActive())scrollId='result-'+pk.n;
  resetAsk=false;pendingBackup=null;
  render(true);
}
function render(top){
  applyPrefs();
  app.dataset.view=view;
  const tab=TAB_OF[view]||view;
  $$('[data-tab]').forEach(a=>{a.dataset.tab===tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  ({sit:renderSit,path:renderPath,kural:renderKural,words:renderWords,record:renderRecord,method:renderMethod,letters:renderLetters,chapter:()=>renderChapter(curCh),kread:()=>renderKuralPage(curK),lesson:()=>renderLesson(cur)})[view]();
  refreshTop();scheduleSitRefresh();updateSpeechControls(app);
  document.title=($('h1',app)?.textContent||tab)+' · Kural Vazhi';
  if(top){
    const target=scrollId&&document.getElementById(scrollId);scrollId=null;
    if(target){
      (target.querySelector('a')||target).focus({preventScroll:true});
      target.scrollIntoView({block:'center'});
    }else{app.focus({preventScroll:true});window.scrollTo(0,0)}
  }
}
function rerender(){const y=window.scrollY;render(false);window.scrollTo(0,y)}
function onRemoteChange(){
  const active=document.activeElement;
  // Preserve the editing node, composition and selection while typing.
  if(SES||sheetEl){refreshTop();return}
  if(active?.matches('textarea,input,select')){
    refreshTop();
    $$('[data-bookmark]',app).forEach(updateBookmark);
    if(view==='kread')$('#kStatus').innerHTML=kStatusHTML(curK);
    if(view==='kural'){$('#libSavedCount').textContent=savedCount();runLibSearch()}
    return;
  }
  const refocus=app.contains(active),open=$('.focus-plan')?.open;
  rerender();
  if(open&&$('.focus-plan'))$('.focus-plan').open=true;
  if(refocus)matchingControl(app,active)?.focus({preventScroll:true});
}
window.addEventListener('storage',e=>{if(e.key===LS&&readOtherTab())onRemoteChange()});
window.addEventListener('hashchange',route);

/* ───────────── events ───────────── */
const pearlFrom=s=>{try{const p=JSON.parse(s);return p&&p.kind?p:null}catch(e){return null}};
document.addEventListener('click',e=>{
  const t=e.target;if(t.closest('#player'))return;
  if(t.closest('.skip-link')){e.preventDefault();app.focus();return}
  const s=t.closest('[data-say]');if(s){say(s.dataset.say,!!s.dataset.slow);return}
  if(t.closest('[data-sheet="close"]')){closeSheet();if(!t.closest('a'))return}
  const wl=t.closest('[data-welcome]');
  if(wl){
    rememberStart();closeSheet();
    if(wl.dataset.welcome==='read'){skipStage(1,true);toast('You can return to sounds from Path.')}
    rerender();return;
  }
  const sit=t.closest('[data-sit]');if(sit)return startSitting(sit.dataset.sit,displayedPlan);
  const ln=t.closest('[data-len]');
  if(ln){
    const open=$('.focus-plan')?.open;
    prefs.len=ln.dataset.len;savePrefs();rerender();
    if(open)$('.focus-plan').open=true;
    $(`[data-len="${prefs.len}"]`).focus({preventScroll:true});return;
  }
  const br=t.closest('[data-breath]');if(br){prefs.breath=br.dataset.breath;savePrefs();rerender();return}
  const th=t.closest('button[data-theme]');
  if(th){
    prefs.theme=th.dataset.theme;savePrefs();applyPrefs();
    $$('button[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b===th)));
    return;
  }
  const st=t.closest('[data-study]');if(st){const P=pearlFrom(st.dataset.study);if(P)startQuick(P);return}
  const pk=t.closest('[data-pick]');if(pk){const P=pearlFrom(pk.dataset.pick);if(P){pickPearl(P);toast('That is the next sitting\'s pearl.');rerender()}return}
  if(t.closest('[data-auto-lesson]')){pickPearl(null);rerender();$('[data-study]')?.focus();return}
  const sk=t.closest('[data-skip]');if(sk){skipStage(+sk.dataset.skip,true);rerender();return}
  const us=t.closest('[data-unskip]');if(us){skipStage(+us.dataset.unskip,false);rerender();return}
  const an=t.closest('[data-anchor]');if(an){setAnchor(+an.dataset.anchor);toast(`Chapter ${an.dataset.anchor} is your anchor. Each sitting takes its next kural.`);rerender();return}
  const rc=t.closest('[data-readch]');if(rc)return startRead(+rc.dataset.readch);
  const cs=t.closest('[data-chstudy]');if(cs)return startChapterStudy(+cs.dataset.chstudy);
  const bookmark=t.closest('[data-bookmark]');if(bookmark)return toggleBookmark(bookmark);
  const saved=t.closest('#libSaved');
  if(saved){libSaved=!libSaved;libPage=0;saved.setAttribute('aria-pressed',String(libSaved));runLibSearch();return}
  if(t.closest('#libReset'))return resetLibrary();
  const page=t.closest('[data-page]');
  if(page){
    libPage+=+page.dataset.page;runLibSearch();
    const heading=$('#matchH');
    if(heading){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'})}
    return;
  }
  const sa=t.closest('[data-sayall]');if(sa){if(!sayLines(chKurals(+sa.dataset.sayall).map(n=>kText(kuralAt(n)))))toast('This device has no Tamil voice here.');return}
  const ks=t.closest('[data-kshow]');if(ks){const n=+ks.dataset.kshow;shown.add(n);const box=$('#km-'+n);if(box)box.innerHTML=kMeaningHTML(kuralAt(n));return}
  if(t.closest('[data-katt],[data-klook],[data-kcancel]')){
    const n=curK.n;
    if(t.closest('[data-katt]')){
      const text=$('#kAtt').value.trim();
      if(!text){toast('Write a word or two first.');$('#kAtt').focus();return}
      saveAttempt(n,text);kHeard(n);persist();
    }else if(t.closest('[data-klook]'))saveAttempt(n,'');
    readingDrafts.delete(n);rerender();$('[data-kredo]').focus({preventScroll:true});return;
  }
  if(t.closest('[data-kredo]')){readingDrafts.set(curK.n,getAttempt(curK.n)||'');rerender();$('#kAtt').focus();return}
  const kc=t.closest('[data-kcrit]');if(kc)return aiInto($('#critOut'),critiquePrompt(curK,getAttempt(curK.n)||''));
  const kp2=t.closest('[data-kpick]');
  if(kp2){
    const word=kp2.dataset.kpick;
    if(keepChoices.get(curK.n)===word)keepChoices.delete(curK.n);else keepChoices.set(curK.n,word);
    $('#keepBox').innerHTML=keepHTML(curK);
    ($('#keepG')||matchingControl(app,kp2))?.focus();return;
  }
  const pkk=t.closest('[data-pickk]');if(pkk){const n=+pkk.dataset.pickk;pickPearl(BY_N[n]&&!nodeDone('k'+n)?{kind:'worked',n,id:'k'+n}:{kind:'kural',n,c:Math.ceil(n/10)});toast(`Kural ${n} is the next sitting's pearl.`);return}
  const skk=t.closest('[data-studyk]');if(skk)return studyKural(+skk.dataset.studyk);
  const bk=t.closest('[data-brk]');if(bk)return breakDown(+bk.dataset.brk);
  if(t.closest('#brkStop')){if(brkCtl)brkCtl.abort();return}
  const chip=t.closest('[data-ask]');if(chip)return ask(chip.dataset.ask);
  if(t.closest('#askStop')){if(askCtl)askCtl.abort();return}
  const cir=t.closest('.cir');if(cir&&view==='lesson')return selectCir(+cir.dataset.c);
  const w=t.closest('.w');if(w&&view==='lesson')return selectCir(+w.dataset.cs.split(',')[0]);
  if(t.closest('#splitBtn')){prefs.split=!prefs.split;savePrefs();$('#split').hidden=!prefs.split;$('#splitBtn').setAttribute('aria-pressed',String(prefs.split));return}
  const trb=t.closest('[data-tr]');if(trb){prefs.tr=trb.dataset.tr;savePrefs();rerender();matchingControl(app,trb)?.focus({preventScroll:true});return}
  const pl=t.closest('[data-pal]');if(pl){libPal=+pl.dataset.pal;prefs.libPal=libPal;savePrefs();rerender();$(`[data-pal="${libPal}"]`).focus({preventScroll:true});return}
  const cons=t.closest('[data-cons]');if(cons){selCons=cons.dataset.cons;$$('[data-cons]').forEach(b=>b.setAttribute('aria-pressed',String(b===cons)));$('#uyirmei').innerHTML=uyirmeiTiles(selCons);updateSpeechControls($('#uyirmei'));return}
  const wd=t.closest('[data-wdel],[data-wundo],[data-wedit],[data-wcancel]');if(wd)return changeWord(wd);
  if(t.closest('#moreFamily')){
    const next=familyLimit;familyLimit+=60;famSearch(familyQuery);
    $$('.fam-w')[next]?.focus();return;
  }
  const au=t.closest('[data-audit]');if(au)return startAudit();
  if(t.closest('[data-lift]')){liftHold();toast('The pause is lifted.');rerender();return}
  const a=t.closest('[data-act]');if(!a)return;
  const act=a.dataset.act;
  if(act==='review')startReview();
  else if(act==='lab')startPronLab();
  else if(act==='export')downloadBackup();
  else if(act==='restore')$('#impFile').click();
  else if(act==='restore-cancel'){pendingBackup=null;$('#restoreReview').textContent='';$('[data-act="restore"]').focus()}
  else if(act==='restore-confirm')finishRestore();
  else if(act==='reset'){pendingBackup=null;resetAsk=true;rerender()}
  else if(act==='reset-no'){resetAsk=false;rerender()}
  else if(act==='reset-yes'){
    const cleared=emptyState();if(state.legacy)cleared.legacy=state.legacy;
    if(!replaceProgress(cleared)){toast('Could not save the reset. Your progress is unchanged.');return}
    resetAsk=false;pendingBackup=null;shown.clear();sessionReadings.clear();
    prefs.lastRead=null;prefs.welcomed=false;savePrefs();
    try{const ks=[];for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i));ks.filter(k=>k&&(/kural-vazhi:(att|brk):/.test(k)||k==='kural-vazhi:v2-backup'||k==='kural-vazhi:dev')).forEach(k=>localStorage.removeItem(k))}catch(err){}
    toast('Progress erased.');rerender()}
});
document.addEventListener('change',e=>{
  const k=e.target.dataset&&e.target.dataset.pref;
  if(k){
    prefs[k]=e.target.checked;savePrefs();applyPrefs();
    if(k==='sfx'&&prefs.sfx)SFX.ok();
    if(k==='aiFree'){stopSay();decideSpeech()}
  }
  else if(e.target.id==='libStage'){libStage=e.target.value;libPage=0;runLibSearch()}
  else if(e.target.id==='setTaOnly'){prefs.taOnly=e.target.checked;savePrefs();rerender()}
  else if(e.target.id==='impFile')previewBackup(e.target);
});
app.addEventListener('input',e=>{
  const id=e.target.id;
  if(id==='kAtt')readingDrafts.set(curK.n,e.target.value);
  else if(id==='keepG')keepDrafts.set(keepChoices.get(curK.n),e.target.value);
  else if(id==='wordsQ')filterWords(e.target.value);
  else if(id==='famQ'){
    familyQuery=e.target.value;familyLimit=60;clearTimeout(famSearch._t);
    famSearch._t=setTimeout(()=>famSearch(familyQuery),150);
  }
  else if(e.target.form?.dataset.gloss)glossDrafts.set(e.target.form.dataset.gloss,e.target.value);
  else if(id==='libQ'){libQ=e.target.value;libPage=0;clearTimeout(libT);libT=setTimeout(runLibSearch,140)}
});
app.addEventListener('submit',e=>{
  const f=e.target;e.preventDefault();
  if(f.id==='askForm'){const v=$('#askIn').value;if(v.trim())ask(v)}
  else if(f.id==='libSearch'){
    runLibSearch();const q=searchQuery(libQ);
    if(/^\d+$/.test(q)&&kuralAt(q)&&$('#result-'+(+q)))location.hash='#kural-'+(+q);
  }
  else if(f.id==='keepForm'){
    const g=$('#keepG').value.trim(),word=keepChoices.get(curK.n);
    if(!g||!word){$('#keepG').focus();return}
    wdAdd(word,g,curK.n);persist();toast('Kept. It comes back for review.');
    keepChoices.delete(curK.n);keepDrafts.delete(word);
    $('#keepBox').innerHTML=keepHTML(curK);refreshTop();
    ($('#keepBox button:enabled')||$('[data-studyk]')).focus({preventScroll:true});
  }
  else if(f.dataset.gloss)saveGloss(f);
});
document.addEventListener('keydown',e=>{if(SES)return;if(e.key==='Escape'&&sheetEl)closeSheet()});

$$('[data-ic]').forEach(el=>{el.innerHTML=ICON[el.dataset.ic]||''});
window.addEventListener('pagehide',e=>{if(SES&&!e.persisted){endRunApply();persist()}});
loadProgress();setSaveNote();
route();
if((migrated||state.legacy)&&!prefs.v3seen&&view==='sit')showRebuilt();
initSpeech();
initRemote();
