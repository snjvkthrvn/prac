/* ───────────── worked mantiram lesson page ───────────── */
let selCir=null;
function segHTML(){
  return `<span class="seg-wrap"><span class="seg-label">Reading guide</span><span class="seg" role="group" aria-label="Reading guide">${[['spoken','Spoken'],['iso','Precise'],['off','Off']].map(([k,l])=>`<button type="button" data-tr="${k}" aria-pressed="${prefs.tr===k}">${l}</button>`).join('')}</span></span>`;
}
function siddhaBoxHTML(S){
  if(!S)return '';
  return `<section class="sec siddha-sec">
    <p class="eyebrow">${ta('மெய்ப்பொருள் · பரிசோதனை')} · Contemplative & Siddha lens</p>
    <h2>${esc(S.t)}</h2>
    <div class="layers">
      <div class="layer"><span class="label">1 · Traditional lineage</span><p>${taWrap(S.claim)}</p></div>
      <div class="layer"><span class="label">2 · Direct observable</span><p>${taWrap(S.obs)}</p></div>
      <div class="layer"><span class="label">3 · Calibration & boundary</span><p>${taWrap(S.bound)}</p></div>
    </div>
  </section>`;
}
function renderLesson(L){
  selCir=null;
  const tan=TAN_OF(L.n),d=fadeOf(L.n);
  let idx=0;
  const cirs=L.lines.map(line=>`<div class="k-line">${line.map(c=>{const i=idx++;return `<button type="button" class="cir" data-c="${i}" aria-pressed="false"><span class="cir-ta" lang="ta">${esc(clean(c))}</span><span class="cir-tr tr">${esc(tr(c))}</span></button>`}).join('')}</div>`).join('');
  app.innerHTML=`
  <nav class="crumbs"><a href="#path">← The path</a><a class="muted" href="#ch-${L.ch[0]}">Section ${L.ch[0]}</a></nav>
  <header class="l-head">
    <p class="eyebrow">Worked mantiram · ${ta(tan.ta)} · ${ta(L.ch[1])}</p>
    <h1>${esc(L.theme)}</h1>
    <p class="muted">Mantiram ${L.n} · ${esc(tan.en)}, section ${L.ch[0]}: ${esc(L.ch[2])}</p>
  </header>
  <div class="leaf"><span class="folio" title="Mantiram ${L.n} in Tamil numerals">${taNum(L.n)}<small>${L.n}</small></span>${cirs}</div>
  <p class="meter">Four lines (${ta('கலிவிருத்தம்')}), ${L.cirs.length} feet (${ta('சீர்')}). Tap any foot to see the words inside it.</p>
  <div class="cir-info" id="cirInfo" hidden></div>
  <div class="toolbar">
    <button type="button" class="btn spk" data-say="${esc(L.cirs.map(clean).join(' '))}">${SPK} Listen</button>
    <button type="button" class="btn" id="splitBtn" aria-pressed="${prefs.split}">Split into words</button>
    <span class="grow"></span>${segHTML()}
  </div>
  <div class="split" id="split" ${prefs.split?'':'hidden'}>
    <p class="split-ta" lang="ta">${esc(L.split)}</p>
    <p class="tr" style="margin:0 0 .3rem">${esc(tr(L.split))}</p>
    <p class="muted small" style="margin:0">${ta('பதம் பிரித்தது')}: the same mantiram with its sandhi undone, one word at a time.</p>
  </div>

  <section class="sec">
    <p class="eyebrow">${ta('சொற்பொருள்')} · Word by word</p>
    <h2>What each word means</h2>
    <div class="words">${L.words.map(w=>`<div class="w" data-cs="${w.cs.join(',')}">
      <div class="w-left"><span class="w-ta" lang="ta">${esc(w.t)}</span><span class="w-tr tr">${esc(tr(w.t))}</span></div>
      <div class="w-right"><p class="w-g">${esc(w.g)}</p><p class="w-n">${esc(w.n)}</p><p class="w-m"><span class="label">Today</span>${ta(w.m)}</p></div>
      ${isAffix(w)?'<span></span>':`<button type="button" class="icon spk" data-say="${esc(w.t)}" aria-label="Hear ${esc(w.t)}">${SPK}</button>`}
    </div>`).join('')}</div>
  </section>

  <section class="sec">
    <p class="eyebrow">${ta('பொருள்')} · Meaning</p>
    <h2>The stanza in plain words</h2>
    <p class="en-mean">${esc(L.en)}</p>
    <div class="modern">
      <span class="label">In today's Tamil</span>
      <p class="ta-prose" lang="ta">${esc(L.ta)}</p>
      <p class="tr small">${esc(tr(L.ta))}</p>
      <button type="button" class="btn small spk" data-say="${esc(L.ta)}">${SPK} Listen</button>
    </div>
  </section>

  <section class="sec">
    <p class="eyebrow">${ta('இலக்கணம்')} · Grammar</p>
    <h2>${esc(L.gram.t)}</h2>
    <p class="gram-b">${esc(L.gram.b)}</p>
    <div class="ex">${L.gram.ex.map(([a,b])=>`<div class="ex-row"><span class="ex-ta"><span lang="ta">${esc(a)}</span><span class="tr">${esc(tr(a))}</span></span><span class="ex-en">${esc(b)}</span></div>`).join('')}</div>
  </section>

  ${siddhaBoxHTML(L.siddha)}

  <section class="sec">
    <p class="eyebrow">${ta('பயிற்சி')} · Study</p>
    <h2>Make it yours</h2>
    <p class="gram-b">This page shows the full worked example. In a sitting it is studied the method's way: heard and shadowed, unpacked with ${d==='full'?'every gloss shown':'glosses held back until you guess'}, rebuilt line by line, explained in your own words, then reviewed on a spaced schedule.</p>
    <div class="done-box" id="kStatus">${kStatusHTML(kuralAt(L.n))}</div>
    <div class="actions" style="margin-top:12px"><button type="button" class="btn primary" data-pickk="${L.n}">${ICON.pearl} Make it the next sitting's pearl</button><button type="button" class="btn" data-studyk="${L.n}">Study it now</button></div>
  </section>

  <section class="sec ask">
    <p class="eyebrow">${ta('கேள்')} · Ask</p>
    <h2>Ask Claude about this mantiram</h2>
    <div class="chips">${ASK_CHIPS.map(c=>`<button type="button" class="chip-btn" data-ask="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <form class="ask-row" id="askForm"><input id="askIn" type="text" autocomplete="off" placeholder="Your own question, in English or Tamil"><button class="btn primary" type="submit">Ask</button></form>
    <div class="answer" id="askOut" hidden></div>
    <div class="actions" style="margin-top:8px"><button type="button" class="btn small" id="askStop" hidden>Stop</button></div>
    <p class="ask-note">Claude questions your reading and answers inquiries about grammar and Siddha concepts while keeping traditional claims distinct from direct observables.</p>
  </section>`;
}
function selectCir(i){
  const L=cur;selCir=selCir===i?null:i;
  $$('.cir').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.c===selCir)));
  $$('.w').forEach(w=>w.classList.toggle('hl',selCir!==null&&w.dataset.cs.split(',').map(Number).includes(selCir)));
  const box=$('#cirInfo');
  if(selCir===null){box.hidden=true;return}
  const ws=L.words.filter(w=>w.cs.includes(selCir));
  box.innerHTML=`<span lang="ta" style="font-weight:600">${esc(clean(L.cirs[selCir]))}</span><span class="plus">=</span>`+ws.map(w=>`<span class="bit"><span lang="ta">${esc(w.t)}</span> <span class="tr">${esc(tr(w.t))}</span> <span class="muted">'${esc(w.g)}'</span></span>`).join('<span class="plus">+</span>');
  box.hidden=false;
}

/* ───────────── questions on worked mantirams ───────────── */
function distinct(pool,n,key,exclude){const seen=new Set(exclude),out=[];for(const x of shuffle(pool)){const k=key(x);if(seen.has(k))continue;seen.add(k);out.push(x);if(out.length===n)break}return out}
function qMeaning(w,L){
  const ds=distinct(CARD_WORDS.filter(x=>x.t!==w.t),3,x=>x.g,[w.g]).map(x=>x.g);
  const opts=shuffle([w.g,...ds]);
  return {prompt:`What does <span class="ta-in" lang="ta">${esc(w.t)}</span> mean in Mantiram ${L.n}?`,opts,ans:opts.indexOf(w.g),explain:esc(w.n)};
}
function qComplete(L){
  const c=Math.floor(Math.random()*L.cirs.length),right=clean(L.cirs[c]);
  const others=LESSONS.filter(x=>x!==L).flatMap(x=>x.cirs.map(clean));
  const opts=shuffle([right,...distinct(others,3,x=>x,[right])]);
  let k=0;
  const kural=L.lines.map(line=>line.map(()=>{const i=k++;return i===c?'<span class="blank" aria-label="missing foot"></span>':esc(clean(L.cirs[i]))}).join(' ')).join('<br>');
  return {prompt:`Which foot completes Mantiram ${L.n}?`,kural,opts,lang:'ta',ans:opts.indexOf(right),explain:`Mantiram ${L.n}: ${ta(L.lines.map(l=>l.map(clean).join(' ')).join(' / '))}`};
}
function qWhich(L){
  const first=x=>clean(x.lines[0].join(' '));
  const ds=distinct(LESSONS.filter(x=>x!==L),3,first,[]).map(first);
  const opts=shuffle([first(L),...ds]);
  return {prompt:`Which mantiram expresses this?`,quote:L.en,opts,lang:'ta',ans:opts.indexOf(first(L)),explain:`That is Mantiram ${L.n}: ${esc(L.theme)}.`};
}

/* ───────────── ask Claude ───────────── */
const ASK_CHIPS=["Quiz me to check I truly understand this mantiram.","Walk me through the sandhi in these four lines.","How do I test this Siddha insight in real life?","How would I express this in everyday spoken Tamil?"];
let askCtl=null;
function askPrompt(L,q){
  return `You are a patient, structurally precise Tamil and Siddha philosophy tutor guiding a learner through Tirumular's Tirumantiram.

${AI_RULES} Here the learner has a worked example open, so explaining grammar or concepts is fine; if they ask to be quizzed, pose one sharp closed-book question and wait.

Answer in under 220 words. Write every Tamil word in Tamil script followed by a romanized reading in parentheses. Plain English, short paragraphs or bullets; no headings.

Mantiram ${L.n} (section ${L.ch[0]}, ${L.ch[1]} / ${L.ch[2]}):
${L.lines.map(l=>clean(l.join(' '))).join('\n')}

Words split out: ${L.split}
Word glosses: ${L.words.map(w=>`${w.t} = ${w.g}`).join('; ')}
Meaning: ${L.en}
Modern Tamil: ${L.ta}
${L.siddha?`Three-layer note: ${L.siddha.claim} | Observable: ${L.siddha.obs} | Boundary: ${L.siddha.bound}`:''}

Learner's question: ${q}`;
}
function renderAnswer(el,text){
  const blocks=esc(text).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').split(/\n{2,}/);
  el.innerHTML=blocks.map(b=>{
    const lines=b.split('\n');
    if(lines.every(l=>/^\s*([-*•]|\d+\.)\s+/.test(l)))return '<ul>'+lines.map(l=>'<li>'+l.replace(/^\s*([-*•]|\d+\.)\s+/,'')+'</li>').join('')+'</ul>';
    return '<p>'+lines.join('<br>')+'</p>';
  }).join('');
}
async function ask(q){
  const L=cur,out=$('#askOut'),stop=$('#askStop');
  if(!aiOn()||!q.trim()||!out)return;
  if(askCtl)askCtl.abort();
  const ctl=new AbortController();askCtl=ctl;
  out.hidden=false;out.innerHTML=`<p class="muted">Thinking about “${esc(q)}”…</p>`;stop.hidden=false;
  try{
    const r=await sample(view==='kread'&&curK?kAskPrompt(curK,q):askPrompt(L,q),{signal:ctl.signal,onText:({text})=>renderAnswer(out,text)});
    renderAnswer(out,r.text);
    if(r.truncated)out.insertAdjacentHTML('beforeend','<p class="muted small">The answer was cut short. Ask a narrower question for the rest.</p>');
  }catch(e){
    const code=e&&e.code;
    if(code==='cancelled'){if(e.text)renderAnswer(out,e.text);else out.hidden=true}
    else if(['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'].includes(code)){sample=null;document.body.classList.remove('has-ask')}
    else{
      const msg=code==='rate_limited'?'Too many questions for now. Try again in a little while.':code==='session_expired'?'Sign in to Claude again, then ask.':code==='refused'?'Claude could not answer that one. Try asking it another way.':'The answer did not come through. Try again.';
      if(e&&e.text&&code!=='refused'){renderAnswer(out,e.text);out.insertAdjacentHTML('beforeend',`<p class="muted small">${esc(msg)}</p>`)}else out.innerHTML=`<p>${esc(msg)}</p>`;
    }
  }finally{if(askCtl===ctl){stop.hidden=true;askCtl=null}}
}
