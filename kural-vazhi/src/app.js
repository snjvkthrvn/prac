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
function renderSit(){
  const len=prefs.len in LENS?prefs.len:'std',L=LENS[len],plan=planSitting(len),m=minsOn(dayKey()),st=curStage(),S=STAGES[st-1],din=auditDueIn();
  const hour=new Date().getHours(),greet=hour<12?'A calm morning is the best time.':hour<18?'One idea, given your full attention.':'Sit, settle, then one idea.';
  app.innerHTML=`
  <header class="l-head sit-head"><p class="eyebrow">${ta('அமர்வு')} · Today</p><h1>${m?`${m} minutes of focus today`:'Today\'s sitting'}</h1><p class="lede">${esc(greet)} Each sitting settles the body, gathers the mind onto one target, works on one new thing until it is yours, then stops cleanly.</p></header>
  ${auditHold()?`<div class="note-card">${ICON.lock}<div><b>New material is paused until ${fmtDate(lastAudit().t+7*DAY)}.</b><p class="small">The last audit found gaps, so sittings review and recite what you have. <a href="#record">Lift the pause</a> if you disagree.</p></div></div>`:''}
  <section class="sit-card" aria-labelledby="sitH">
    <div class="sit-top"><h2 id="sitH">The plan</h2><div class="seg" role="group" aria-label="Sitting length">${Object.keys(LENS).map(k=>`<button type="button" data-len="${k}" aria-pressed="${k===len}">${esc(LENS[k].label)}</button>`).join('')}</div></div>
    <p class="muted small">${esc(L.d)}</p>
    <ol class="proto">
      <li><span class="pr-n">1</span><span class="pr-t"><b>Settle</b> · ${L.breath} min of slow breathing, sitting upright</span></li>
      <li><span class="pr-n">2</span><span class="pr-t"><b>Gather in</b> · phone away, one target: <em>${esc(plan.target)}</em></span></li>
      <li><span class="pr-n">3</span><span class="pr-t"><b>Focus</b> · ${L.focus} min${L.focus>=30?', with a moment of reflection every 15':''}</span>${planListHTML(plan)}</li>
      <li><span class="pr-n">4</span><span class="pr-t"><b>Teach back</b> · ${L.teach} min, from memory, closed book</span></li>
      <li><span class="pr-n">5</span><span class="pr-t"><b>Rest</b> · ${L.rest} min with no input, so it settles</span></li>
    </ol>
    <div class="actions"><button type="button" class="btn primary big" data-sit="${len}">${ICON.sit} Begin the sitting</button>
      ${kDue().length+wdDue().length?`<button type="button" class="btn" data-act="review">${ICON.redo} Just review what is due</button>`:''}
      <button type="button" class="btn" data-act="lab">${ICON.mic} Pronunciation lab${soundDue().length?` · ${soundDue().length} due`:''}</button></div>
  </section>
  <section class="sec"><p class="eyebrow">The four strands · this week</p><h2>Keep them in balance</h2>${strandBarsHTML(weekLog(7),'This week by strand')}</section>
  <section class="sec two-col">
    <a class="kstrip" href="#path"><span class="ks-ic">${ICON.path}</span><span class="ks-t"><b>Stage ${st}: ${esc(S.title)}</b><span class="muted small">${esc(S.lever)}</span></span><span class="ks-go" aria-hidden="true">→</span></a>
    ${din==null?`<a class="kstrip" href="#method"><span class="ks-ic">${ICON.book}</span><span class="ks-t"><b>How the method works</b><span class="muted small">What each step is for, and why</span></span><span class="ks-go" aria-hidden="true">→</span></a>`
      :`<button type="button" class="kstrip" data-audit="1"><span class="ks-ic">${ICON.target}</span><span class="ks-t"><b>${din<=0?'Your audit is due':'Next audit in '+din+' day'+(din===1?'':'s')}</b><span class="muted small">An unaided check every four weeks</span></span><span class="ks-go" aria-hidden="true">→</span></button>`}
  </section>`;
}

/* ───────────── Path: four stages ───────────── */
function nodeRow(x){
  const P=x.kind==='worked'?{kind:'worked',n:x.n,id:x.id}:x.kind==='pattern'?{kind:'pattern',id:x.id}:{kind:'sound',id:x.id};
  const done=nodeDone(x.id),skip=(state.done[x.id]||{}).skip,next=JSON.stringify(nextPearl()||{})===JSON.stringify(P),I=pearlInfo(P);
  const desc=x.kind==='sound'?SOUND_LESSONS.find(s=>s.id===x.id).d:x.kind==='pattern'?PLESSONS.find(p=>p.id===x.id).ids.map(id=>PBY[id].form).join('   '):esc(chapterAt(Math.ceil(x.n/10)).ta)+' · '+fadeLabel(fadeOf(x.n));
  const ic=x.kind==='sound'?`<span class="b-letter" lang="ta">அ</span>`:x.kind==='pattern'?ICON.star:ICON.leaf;
  return `<li class="pnode2${done?' done':''}${next?' next':''}"><span class="pn-ic">${done?ICON.check:ic}</span>
    <span class="pn-t">${x.kind==='worked'?`<a href="#k${x.n}"><b>${esc(I.title)}</b></a>`:`<b>${esc(I.title)}</b>`}<small${x.kind==='pattern'?' lang="ta"':''}>${x.kind==='pattern'?esc(desc):desc}</small>${skip?'<small class="muted">Skipped</small>':''}${next?'<small class="pn-next">Next pearl</small>':''}</span>
    <span class="pn-acts"><button type="button" class="btn small" data-study='${esc(JSON.stringify(P))}'>Study now</button>${!done&&!next?`<button type="button" class="btn small ghost" data-pick='${esc(JSON.stringify(P))}'>Make next</button>`:''}</span></li>`;
}
// a finished stage folds its lessons away; they stay one tap from review
const nodesHTML=(xs,folded)=>folded?`<details class="stg-more"><summary>All ${xs.length} lessons, to study again</summary><ol class="pnodes">${xs.map(nodeRow).join('')}</ol></details>`:`<ol class="pnodes">${xs.map(nodeRow).join('')}</ol>`;
function renderPath(){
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
function wordRow(id){
  const w=state.wd[id],now=Date.now();
  return `<div class="wl" data-q="${esc((w.ta+' '+(w.g||'')+' '+spokenWord(w.ta)).toLowerCase())}"><div class="wl-main"><span class="wl-ta" lang="ta">${esc(w.ta)}</span>${trSpan(w.ta)}</div>
    <div class="wl-en">${w.g?esc(w.g):'<em class="muted">no gloss yet</em>'}${w.n?` <a class="muted small" href="#kural-${w.n}">· Kural ${w.n}</a>`:''}</div>
    <span class="smeter" role="img" aria-label="Strength ${w.b||0} of 8">${[1,2,3,4,5,6,7,8].map(i=>`<i${i<=(w.b||0)?' class="on"':''}></i>`).join('')}</span>
    ${w.g&&(w.d||0)<=now?'<span class="due">Due</span>':'<span></span>'}
    <button type="button" class="icon" data-wdel="${esc(id)}" aria-label="Remove ${esc(w.ta)}">${ICON.x}</button></div>`;
}
function renderWords(){
  const live=wdLive().filter(id=>!state.wd[id].pat),todo=wdTodo().filter(id=>!state.wd[id].pat),due=wdDue().length,pats=PATTERNS.filter(P=>state.wd['p:'+P.id]&&!state.wd['p:'+P.id].x);
  app.innerHTML=`
  <header class="l-head"><p class="eyebrow">${ta('சொல்')} · Words</p><h1>Your words</h1>
    <p class="lede">Words you chose from the kurals and glossed in your own words, the building blocks that recur all through the Kural, and a way to explore how one root branches across it.</p></header>
  <div class="stats"><div class="stat"><span class="num tnum">${live.length-todo.length}</span><span class="lab">words with your gloss</span></div><div class="stat"><span class="num tnum">${due}</span><span class="lab">due for review</span></div><div class="stat"><span class="num tnum">${pats.length}<small>/${PATTERNS.length}</small></span><span class="lab">patterns learned</span></div></div>
  ${due||kDue().length?`<div class="actions" style="margin-top:16px"><button type="button" class="btn primary" data-act="review">${ICON.redo} Review what is due</button></div>`:''}
  ${todo.length?`<section class="sec"><p class="eyebrow">To gloss</p><h2>Words you marked while reading</h2><p class="gram-b">Write what each means, in your own words. Open its kural if you need the context.</p>
    ${todo.map(id=>{const w=state.wd[id];return `<form class="ask-row gl-row" data-gloss="${esc(id)}"><span class="gl-ta" lang="ta">${esc(w.ta)}</span>${w.n?`<a class="small" href="#kural-${w.n}">Kural ${w.n}</a>`:''}<label class="sr" for="gl-${esc(id)}">Gloss for ${esc(w.ta)}</label><input id="gl-${esc(id)}" type="text" autocomplete="off" placeholder="It means…"><button class="btn small" type="submit">Save</button><button type="button" class="icon" data-wdel="${esc(id)}" aria-label="Remove">${ICON.x}</button></form>`}).join('')}</section>`:''}
  <section class="sec"><p class="eyebrow">${ta('சொற்கள்')} · Your deck</p><h2>Words in review</h2>
    ${live.length-todo.length?`<div class="ask-row" style="max-width:420px"><label class="sr" for="wordsQ">Search your words</label><input id="wordsQ" type="search" placeholder="Search in Tamil or English" autocomplete="off"></div>
      <div class="wl-g">${live.filter(id=>state.wd[id].g).sort((a,b)=>(state.wd[a].b||0)-(state.wd[b].b||0)).map(wordRow).join('')}</div><p class="muted" id="wordsNone" hidden>No words match.</p>`
      :`<div class="panel"><p>Your deck fills as you keep words from the kurals you study: in a sitting, or from any kural's page.</p></div>`}</section>
  <section class="sec"><p class="eyebrow">${ta('அடிப்படை')} · Building blocks</p><h2>The patterns that recur</h2>
    <p class="gram-b">Most feet of the Kural occur only once, but its endings and small words come back again and again. These are the commonest, with how often their commonest forms occur.</p>
    ${PLESSONS.map(PL=>`<div class="pl-group"><h3>${esc(PL.title)} <span class="muted small" lang="ta">${esc(PL.ta)}</span></h3>${PL.ids.map(id=>{const P=PBY[id],on=!!(state.wd['p:'+id]&&!state.wd['p:'+id].x);
      return `<details class="pat-d${on?' on':''}"><summary><span class="pat-form" lang="ta">${esc(P.form)}</span><span>${esc(P.name)}</span><span class="muted small tnum">${patternCount(id)}×</span>${on?`<span class="kst s3">${CHECK}<span>learned</span></span>`:''}</summary><p>${taWrap(P.body)}</p><div class="say-list">${P.ex.map(([w,n,g])=>`<div class="say-row"><span class="sw" lang="ta">${esc(w)}</span><span class="sg">${esc(g)} <a class="muted" href="#kural-${n}">· Kural ${n}</a></span><button type="button" class="icon spk" data-say="${esc(w)}" aria-label="Hear ${esc(w)}">${SPK}</button></div>`).join('')}</div></details>`}).join('')}</div>`).join('')}</section>
  <section class="sec"><p class="eyebrow">${ta('வேர்')} · Families</p><h2>How one root branches</h2>
    <p class="gram-b">Type the start of a word in Tamil, such as <span lang="ta">கல்</span> or <span lang="ta">அற</span>, to see every foot of the Kural that begins with it. Grouping a word with its relatives makes all of them easier to hold.</p>
    <div class="ask-row" style="max-width:420px"><label class="sr" for="famQ">Start of a word, in Tamil</label><input id="famQ" type="search" placeholder="கல்" autocomplete="off" lang="ta"></div><div id="famOut" class="fam"></div></section>`;
}
function filterWords(q){
  q=q.trim().toLowerCase();let any=false;
  $$('.wl').forEach(r=>{const on=!q||r.dataset.q.includes(q);r.hidden=!on;if(on)any=true});
  const n=$('#wordsNone');if(n)n.hidden=any;
}
function famSearch(q){
  const out=$('#famOut');if(!out)return;q=taKey(q);
  if(q.length<2){out.innerHTML='';return}
  const f=kFreq(),hits=[...f.entries()].filter(([w])=>w.startsWith(q)).sort((a,b)=>b[1]-a[1]),first={};
  for(let n=1;n<=K_N&&Object.keys(first).length<hits.length;n++)kuralAt(n).cirs.forEach(c=>{const w=foot(c);if(w.startsWith(q)&&!first[w])first[w]=n});
  out.innerHTML=hits.length?`<p class="muted small">${hits.length} different feet begin with <span lang="ta">${esc(q)}</span>, ${hits.reduce((a,x)=>a+x[1],0)} times in all.</p><div class="fam-l">${hits.slice(0,60).map(([w,c])=>`<a class="fam-w" href="#kural-${first[w]}"><span lang="ta">${esc(w)}</span><small class="tnum">${c}×</small></a>`).join('')}</div>`:`<p class="muted small">No foot of the Kural begins with <span lang="ta">${esc(q)}</span>.</p>`;
}

/* ───────────── Record ───────────── */
function sitCal(){
  const cells=[],d=new Date();d.setDate(d.getDate()-34);
  for(let i=0;i<35;i++){const k=dayKey(d),x=logOn(k),m=Math.round(x.f/60);cells.push(`<span class="cal-c ${x.n?'met':m?'some':''}${i===34?' today':''}" title="${d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}: ${x.n?x.n+' sitting'+(x.n>1?'s':'')+', ':''}${m} min"></span>`);d.setDate(d.getDate()+1)}
  return `<div class="cal" role="img" aria-label="Sittings over the last five weeks">${cells.join('')}</div><div class="cal-key small muted"><span><i class="cal-c met"></i>A sitting</span><span><i class="cal-c some"></i>Some study</span><span><i class="cal-c"></i>None</span></div>`;
}
let resetAsk=false;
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
      ${tog('setTaOnly','taOnly','Tamil only','No English in exercises and reading (Stage 4).')}
      ${tog('setAi','aiFree','No Claude','Turns off every Claude feature, for bare-metal practice. Audits are always without Claude.')}
      ${tog('setSfx','sfx','Sounds','A soft tone for answers and a bell at the start and end of rest.')}
      ${tog('setAuto','auto','Play Tamil automatically','When a voice is available.')}
      <div class="set-row"><div><b>Backup</b><p class="muted small">Download your progress as a file, or restore from one. Restoring replaces what is here.</p></div>
        <div class="actions"><button type="button" class="btn ghost" data-act="export">Download backup</button><label class="btn ghost" for="impFile">Restore…</label><input id="impFile" type="file" accept="application/json" class="sr"></div></div>
      <div class="set-row"><div><b>Reset progress</b><p class="muted small">Clears kurals, words, sittings and audits${remote?' on every device':' in this browser'}.</p></div>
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

/* ───────────── welcome ───────────── */
function showWelcome(){
  prefs.welcomed=true;savePrefs();
  showSheet(`<p class="eyebrow"><span lang="ta">வணக்கம்</span> · Welcome</p><h2 id="shH">The Kural, the Vivekananda way</h2>
    <p class="muted">One sitting a day: settle, gather in, give one kural your full attention, teach it back from memory, then rest. Can you already read the Tamil script?</p>
    <div class="actions col"><button type="button" class="btn primary big" data-welcome="sounds">Start with the sounds</button><button type="button" class="btn big" data-welcome="read">I can read Tamil: skip to the worked kurals</button><a class="linkbtn" href="#method" data-sheet="close">How the method works</a></div>`);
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
  if(SES){endRunApply();closePlayer(true)}
  closeSheet();
  if(ALIAS[h])h=ALIAS[h];
  if(VIEWS.includes(h))view=h;
  else if((m=/^k(\d+)$/.exec(h))&&BY_N[m[1]]){view='lesson';cur=BY_N[m[1]]}
  else if((m=/^ch-(\d+)$/.exec(h))&&chapterAt(m[1])){view='chapter';curCh=+m[1]}
  else if((m=/^kural-(\d+)$/.exec(h))&&kuralAt(m[1])){view='kread';curK=kuralAt(m[1])}
  else view='sit';
  if(brkCtl){brkCtl.abort();brkCtl=null}
  if(aiCtl){aiCtl.abort();aiCtl=null}
  if(typeof askCtl!=='undefined'&&askCtl){askCtl.abort();askCtl=null}
  scrollId=view==='chapter'&&pv==='kread'&&pk&&pk.ch===curCh?'kc-'+pk.n:null;
  resetAsk=false;
  render(true);
}
function render(top){
  applyPrefs();
  const tab=TAB_OF[view]||view;
  $$('[data-tab]').forEach(a=>{a.dataset.tab===tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  ({sit:renderSit,path:renderPath,kural:renderKural,words:renderWords,record:renderRecord,method:renderMethod,letters:renderLetters,chapter:()=>renderChapter(curCh),kread:()=>renderKuralPage(curK),lesson:()=>renderLesson(cur)})[view]();
  refreshTop();
  if(top){window.scrollTo(0,0);if(scrollId){const el=document.getElementById(scrollId);scrollId=null;if(el)el.scrollIntoView({block:'center'})}}
}
function rerender(){const y=window.scrollY;render(false);window.scrollTo(0,y)}
function onRemoteChange(){if(!SES)rerender();else refreshTop()}
window.addEventListener('hashchange',route);

/* ───────────── events ───────────── */
const pearlFrom=s=>{try{const p=JSON.parse(s);return p&&p.kind?p:null}catch(e){return null}};
document.addEventListener('click',e=>{
  const t=e.target;if(t.closest('#player'))return;
  const s=t.closest('[data-say]');if(s){say(s.dataset.say,!!s.dataset.slow);return}
  if(t.closest('[data-sheet="close"]')){closeSheet();if(!t.closest('a'))return}
  const wl=t.closest('[data-welcome]');if(wl){closeSheet();if(wl.dataset.welcome==='read'){skipStage(1,true);persist()}rerender();return}
  const sit=t.closest('[data-sit]');if(sit)return startSitting(sit.dataset.sit);
  const ln=t.closest('[data-len]');if(ln){prefs.len=ln.dataset.len;savePrefs();rerender();return}
  const br=t.closest('[data-breath]');if(br){prefs.breath=br.dataset.breath;savePrefs();rerender();return}
  const th=t.closest('button[data-theme]');
  if(th){
    prefs.theme=th.dataset.theme;savePrefs();applyPrefs();
    $$('button[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b===th)));
    return;
  }
  const st=t.closest('[data-study]');if(st){const P=pearlFrom(st.dataset.study);if(P)startQuick(P);return}
  const pk=t.closest('[data-pick]');if(pk){const P=pearlFrom(pk.dataset.pick);if(P){pickPearl(P);toast('That is the next sitting\'s pearl.');rerender()}return}
  const sk=t.closest('[data-skip]');if(sk){skipStage(+sk.dataset.skip,true);persist();rerender();return}
  const us=t.closest('[data-unskip]');if(us){skipStage(+us.dataset.unskip,false);persist();rerender();return}
  const an=t.closest('[data-anchor]');if(an){setAnchor(+an.dataset.anchor);toast(`Chapter ${an.dataset.anchor} is your anchor. Each sitting takes its next kural.`);rerender();return}
  const rc=t.closest('[data-readch]');if(rc)return startRead(+rc.dataset.readch);
  const cs=t.closest('[data-chstudy]');if(cs)return startChapterStudy(+cs.dataset.chstudy);
  const sa=t.closest('[data-sayall]');if(sa){if(!sayLines(chKurals(+sa.dataset.sayall).map(n=>kText(kuralAt(n)))))toast('This device has no Tamil voice here.');return}
  const ks=t.closest('[data-kshow]');if(ks){const n=+ks.dataset.kshow;shown.add(n);const box=$('#km-'+n);if(box)box.innerHTML=kMeaningHTML(kuralAt(n));return}
  const ka=t.closest('[data-katt]');if(ka){const v=($('#kAtt')||{}).value||'';if(v.trim().length<2){toast('Write a word or two first, or choose “Show me first”.');return}saveAttempt(curK.n,v.trim());kHeard(curK.n);persist();rerender();return}
  const kl=t.closest('[data-klook]');if(kl){saveAttempt(curK.n,'');rerender();return}
  const kr=t.closest('[data-kredo]');if(kr){try{localStorage.removeItem(ATT_LS+curK.n)}catch(err){}rerender();return}
  const kc=t.closest('[data-kcrit]');if(kc)return aiInto($('#critOut'),critiquePrompt(curK,getAttempt(curK.n)||''));
  const kp2=t.closest('[data-kpick]');if(kp2){keepSel=keepSel===kp2.dataset.kpick?null:kp2.dataset.kpick;$('#keepBox').innerHTML=keepHTML(curK);const g=$('#keepG');if(g)g.focus();return}
  const pkk=t.closest('[data-pickk]');if(pkk){const n=+pkk.dataset.pickk;pickPearl(BY_N[n]&&!nodeDone('k'+n)?{kind:'worked',n,id:'k'+n}:{kind:'kural',n,c:Math.ceil(n/10)});toast(`Kural ${n} is the next sitting's pearl.`);return}
  const skk=t.closest('[data-studyk]');if(skk)return studyKural(+skk.dataset.studyk);
  const bk=t.closest('[data-brk]');if(bk)return breakDown(+bk.dataset.brk);
  if(t.closest('#brkStop')){if(brkCtl)brkCtl.abort();return}
  const chip=t.closest('[data-ask]');if(chip)return ask(chip.dataset.ask);
  if(t.closest('#askStop')){if(askCtl)askCtl.abort();return}
  const cir=t.closest('.cir');if(cir&&view==='lesson')return selectCir(+cir.dataset.c);
  const w=t.closest('.w');if(w&&view==='lesson')return selectCir(+w.dataset.cs.split(',')[0]);
  if(t.closest('#splitBtn')){prefs.split=!prefs.split;savePrefs();$('#split').hidden=!prefs.split;$('#splitBtn').setAttribute('aria-pressed',String(prefs.split));return}
  const trb=t.closest('[data-tr]');if(trb){prefs.tr=trb.dataset.tr;savePrefs();rerender();return}
  const pl=t.closest('[data-pal]');if(pl){libPal=+pl.dataset.pal;prefs.libPal=libPal;savePrefs();rerender();return}
  const cons=t.closest('[data-cons]');if(cons){selCons=cons.dataset.cons;$$('[data-cons]').forEach(b=>b.setAttribute('aria-pressed',String(b===cons)));$('#uyirmei').innerHTML=uyirmeiTiles(selCons);return}
  const wd=t.closest('[data-wdel]');if(wd){wdRemove(wd.dataset.wdel);rerender();return}
  const au=t.closest('[data-audit]');if(au)return startAudit();
  if(t.closest('[data-lift]')){liftHold();toast('The pause is lifted.');rerender();return}
  const a=t.closest('[data-act]');if(!a)return;
  const act=a.dataset.act;
  if(act==='review')startReview();
  else if(act==='lab')startPronLab();
  else if(act==='export'){const b=new Blob([JSON.stringify(state)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='kural-vazhi-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
  else if(act==='reset'){resetAsk=true;rerender()}
  else if(act==='reset-no'){resetAsk=false;rerender()}
  else if(act==='reset-yes'){resetAsk=false;const leg=state.legacy;state=emptyState();if(leg)state.legacy=leg;
    try{const ks=[];for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i));ks.filter(k=>k&&(/kural-vazhi:(att|brk):/.test(k)||k==='kural-vazhi:v2-backup'||k==='kural-vazhi:dev')).forEach(k=>localStorage.removeItem(k))}catch(err){}
    persist();toast('Progress erased.');rerender()}
});
document.addEventListener('change',e=>{
  const k=e.target.dataset&&e.target.dataset.pref;
  if(k){prefs[k]=e.target.checked;savePrefs();applyPrefs();if(k==='sfx'&&prefs.sfx)SFX.ok();if(k==='aiFree'||k==='hideEn'||k==='taOnly')rerender()}
  else if(e.target.id==='setTaOnly'){prefs.taOnly=e.target.checked;savePrefs();rerender()}
  else if(e.target.id==='impFile'){const f=e.target.files&&e.target.files[0];if(!f)return;
    f.text().then(txt=>{try{const s=migrate(JSON.parse(txt));if(!s)throw new Error('bad');
      state=s;persist();toast('Backup restored.');rerender()}catch(err){toast('That file is not a Kural Vazhi backup.')}})}
});
app.addEventListener('input',e=>{
  const id=e.target.id;
  if(id==='wordsQ')filterWords(e.target.value);
  else if(id==='famQ'){clearTimeout(famSearch._t);famSearch._t=setTimeout(()=>famSearch(e.target.value),150)}
  else if(id==='libQ'){clearTimeout(libT);libT=setTimeout(runLibSearch,140)}
});
app.addEventListener('submit',e=>{
  const f=e.target;e.preventDefault();
  if(f.id==='askForm'){const v=$('#askIn').value;if(v.trim())ask(v)}
  else if(f.id==='libSearch'){const q=$('#libQ').value.trim();if(/^\d+$/.test(q)&&kuralAt(q)){libQ='';location.hash='#kural-'+(+q)}else{clearTimeout(libT);runLibSearch()}}
  else if(f.id==='keepForm'){const g=$('#keepG').value.trim();if(!g){$('#keepG').focus();return}wdAdd(keepSel,g,curK.n);persist();toast('Kept. It comes back for review.');keepSel=null;$('#keepBox').innerHTML=keepHTML(curK);refreshTop()}
  else if(f.dataset.gloss){const id=f.dataset.gloss,v=f.querySelector('input').value.trim();if(!v)return;const o=state.wd[id];if(o){o.g=v;o.t=Date.now();o.d=Date.now()+20*60e3;persist()}rerender()}
});
document.addEventListener('keydown',e=>{if(SES)return;if(e.key==='Escape'&&sheetEl)closeSheet()});

$$('[data-ic]').forEach(el=>{el.innerHTML=ICON[el.dataset.ic]||''});
window.addEventListener('pagehide',e=>{if(SES&&!e.persisted){endRunApply();persist()}});
route();
if(!prefs.welcomed&&firstRun&&view==='sit')showWelcome();
else if((migrated||state.legacy)&&!prefs.v3seen&&view==='sit')showRebuilt();
initSpeech();
initRemote();
