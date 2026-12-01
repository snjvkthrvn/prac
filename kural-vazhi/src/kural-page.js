/* ───────────── lesson ───────────── */
let selCir=null;
function segHTML(){
  return `<span class="seg-wrap"><span class="seg-label">Reading guide</span><span class="seg" role="group" aria-label="Reading guide">${[['spoken','Spoken'],['iso','Precise'],['off','Off']].map(([k,l])=>`<button type="button" data-tr="${k}" aria-pressed="${prefs.tr===k}">${l}</button>`).join('')}</span></span>`;
}
function renderLesson(L){
  selCir=null;
  const pal=PAL(L.n),d=isDone(L.n),u=KURAL_UNIT[L.n];
  let idx=0;
  const cirs=L.lines.map(line=>`<div class="k-line">${line.map(c=>{const i=idx++;return `<button type="button" class="cir" data-c="${i}" aria-pressed="false"><span class="cir-ta" lang="ta">${esc(clean(c))}</span><span class="cir-tr tr">${esc(tr(c))}</span></button>`}).join('')}</div>`).join('');
  const nCards=CARD_WORDS.filter(w=>w.Ls.includes(L)).length;
  app.innerHTML=`
  <nav class="crumbs"><a href="#learn">← The path</a><span class="muted">${u?esc(u.label):'Thirukkural'}</span></nav>
  <header class="l-head">
    <p class="eyebrow">${ta(pal.ta)} · ${ta('அதிகாரம் '+L.ch[0])} · ${ta(L.ch[1])}</p>
    <h1>${esc(L.theme)}</h1>
    <p class="muted">Kural ${L.n}, from chapter ${L.ch[0]}: ${esc(L.ch[2])}</p>
  </header>
  <div class="leaf"><span class="folio" title="Kural ${L.n} in Tamil numerals">${taNum(L.n)}<small>${L.n}</small></span>${cirs}</div>
  <p class="meter">Two lines, seven feet (${ta('சீர்')}): four, then three. Tap a foot to see the words inside it.</p>
  <div class="cir-info" id="cirInfo" hidden></div>
  <div class="toolbar">
    <button type="button" class="btn spk" data-say="${esc(L.cirs.join(' '))}">${SPK} Listen</button>
    <button type="button" class="btn" id="splitBtn" aria-pressed="${prefs.split}">Split into words</button>
    <span class="grow"></span>${segHTML()}
  </div>
  <div class="split" id="split" ${prefs.split?'':'hidden'}>
    <p class="split-ta" lang="ta">${esc(L.split)}</p>
    <p class="tr" style="margin:0 0 .3rem">${esc(tr(L.split))}</p>
    <p class="muted small" style="margin:0">${ta('பதம் பிரித்தது')}: the same kural with its sandhi undone, one word at a time.</p>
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
    <h2>The couplet in plain words</h2>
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

  <section class="sec">
    <p class="eyebrow">${ta('பயிற்சி')} · Practice</p>
    <h2>Make it stick</h2>
    <p class="gram-b">A short session on this kural: what its words mean, the missing foot, and putting both lines back in order. Finishing it marks the kural as learned.</p>
    <div class="actions"><button type="button" class="btn primary" data-act="kpractice">Practise this kural</button></div>
    <div class="done-box" id="doneBox">${doneBoxHTML(L,d,nCards)}</div>
  </section>

  <section class="sec ask">
    <p class="eyebrow">${ta('கேள்')} · Ask</p>
    <h2>Ask Claude about this kural</h2>
    <div class="chips">${ASK_CHIPS.map(c=>`<button type="button" class="chip-btn" data-ask="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <form class="ask-row" id="askForm"><input id="askIn" type="text" autocomplete="off" placeholder="Your own question, in English or Tamil"><button class="btn primary" type="submit">Ask</button></form>
    <div class="answer" id="askOut" hidden></div>
    <div class="actions" style="margin-top:8px"><button type="button" class="btn small" id="askStop" hidden>Stop</button></div>
    <p class="ask-note">Answers use your own Claude account and can be wrong; check anything surprising against the notes above.</p>
  </section>

  ${pagerHTML('k'+L.n)}`;
}
function doneBoxHTML(L,d,n){
  return d?`<button type="button" class="btn primary" disabled>${CHECK} Learned</button><span>Its ${n} words are in your practice deck.</span><button type="button" class="linkbtn" data-act="undo">Undo</button>`
          :`<span>Practise it, or if you already know it:</span><button type="button" class="linkbtn" data-act="learn">mark it as learned</button>`;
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

/* ───────────── questions ───────────── */
function distinct(pool,n,key,exclude){const seen=new Set(exclude),out=[];for(const x of shuffle(pool)){const k=key(x);if(seen.has(k))continue;seen.add(k);out.push(x);if(out.length===n)break}return out}
function qMeaning(w,L){
  const ds=distinct(CARD_WORDS.filter(x=>x.t!==w.t),3,x=>x.g,[w.g]).map(x=>x.g);
  const opts=shuffle([w.g,...ds]);
  return {prompt:`What does <span class="ta-in" lang="ta">${esc(w.t)}</span> mean in Kural ${L.n}?`,opts,ans:opts.indexOf(w.g),explain:esc(w.n)};
}
function qScript(w){
  const fn=prefs.tr==='iso'?isoWord:spokenWord,right=fn(w.t);
  const ds=distinct(CARD_WORDS.filter(x=>x.t!==w.t),3,x=>fn(x.t),[right]).map(x=>fn(x.t));
  const opts=shuffle([right,...ds]);
  return {prompt:'How do you read this word?',big:w.t,opts,ans:opts.indexOf(right),explain:`${ta(w.t)} is read <em>${esc(right)}</em> and means '${esc(w.g)}'.`};
}
function qComplete(L){
  const c=Math.floor(Math.random()*7),right=clean(L.cirs[c]);
  const others=LESSONS.filter(x=>x!==L).flatMap(x=>x.cirs.map(clean));
  const opts=shuffle([right,...distinct(others,3,x=>x,[right])]);
  let k=0;
  const kural=L.lines.map(line=>line.map(()=>{const i=k++;return i===c?'<span class="blank" aria-label="missing foot"></span>':esc(clean(L.cirs[i]))}).join(' ')).join('<br>');
  return {prompt:`Which foot completes Kural ${L.n}?`,kural,opts,lang:'ta',ans:opts.indexOf(right),explain:`The whole kural: ${ta(L.cirs.map(clean).join(' '))}`};
}
function qWhich(L){
  const first=x=>clean(x.lines[0].join(' '));
  const ds=distinct(LESSONS.filter(x=>x!==L),3,first,[]).map(first);
  const opts=shuffle([first(L),...ds]);
  return {prompt:`Which kural says this?`,quote:L.en,opts,lang:'ta',ans:opts.indexOf(first(L)),explain:`That is Kural ${L.n}: ${esc(L.theme.toLowerCase())}.`};
}
function lessonQuestions(L){
  const ws=shuffle(CARD_WORDS.filter(w=>w.Ls.includes(L))).slice(0,2).map(c=>inLesson(c,L));
  return [...ws.map(w=>qMeaning(w,L)),qComplete(L)];
}
/* ───────────── ask Claude ───────────── */
const ASK_CHIPS=["How would I say this in everyday spoken Tamil?","Give me three simple sentences that use words from this kural.","Walk me through the sandhi in this kural.","Which of these words will I still hear today?"];
let askCtl=null;
function askPrompt(L,q){
  return `You are a patient Tamil tutor. The learner is a heritage speaker relearning Tamil through the Thirukkural. They can follow some Tamil but are rebuilding reading and grammar.

Answer their question about the kural below in under 220 words unless they ask for more. Write every Tamil word in Tamil script followed by a romanized reading in parentheses, for example கற்க (karka). Explain in plain English. When you give spoken or colloquial Tamil, say so. If commentators disagree about a reading, say so briefly. Use short paragraphs or a short list; no headings.

Kural ${L.n} (chapter ${L.ch[0]}, ${L.ch[1]} / ${L.ch[2]}):
${L.lines.map(l=>clean(l.join(' '))).join('\n')}

Words split out: ${L.split}
Word glosses: ${L.words.map(w=>`${w.t} = ${w.g}`).join('; ')}
Meaning: ${L.en}
Modern Tamil: ${L.ta}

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
  if(!sample||!q.trim()||!out)return;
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

