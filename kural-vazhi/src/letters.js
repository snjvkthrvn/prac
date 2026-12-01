/* ───────────── letters ───────────── */
let selCons='க';
const MEI=[['வல்லினம்','hard','கசடதபற'],['மெல்லினம்','soft, nasal','ஙஞணநமன'],['இடையினம்','in between','யரலவழள']];
const TRICKY=[
 {h:'ல · ள · ழ',t:'Three l sounds. ல: tongue tip just behind the upper teeth. ள: curl the tip back and touch the roof of the mouth. ழ: curl further back and do not touch; this is the zh in தமிழ்.',ex:[['வலி','pain'],['வளி','wind'],['வழி','way, path']]},
 {h:'ந · ன · ண',t:'ந and ன sound nearly alike; ந mostly starts a word and ன ends it, as in நான். ண is the curled-back n.',ex:[['நான்','I'],['மனம்','mind'],['மணம்','fragrance']]},
 {h:'ர · ற',t:'ர is a light tap. ற is firmer, close to a trill. Doubled, ற்ற sounds like tr, and ன்ற like ndr.',ex:[['அரம்','a file (tool)'],['அறம்','virtue'],['நன்றி','thanks']]}
];
function renderLetters(){
  const iso=isoWord,sp=spokenWord;
  app.innerHTML=`
  <header class="l-head">
    <p class="eyebrow">${ta('எழுத்து')} · Letters</p>
    <h1>Life, body, and the letter in between</h1>
    <p class="lede">Tamil grammar calls vowels ${ta('உயிர்')} (life) and consonants ${ta('மெய்')} (body). Join them and you get ${ta('உயிர்மெய்')}, a body with life in it, like ${ta('கா')}. Twelve vowels, eighteen consonants, 216 combinations and one ${ta('ஃ')} make the 247 letters. Where your device can speak Tamil, tap a letter to hear it.</p>
  </header>

  <section class="sec" style="margin-top:28px">
    <p class="eyebrow">${ta('உயிர் எழுத்து')} · Vowels</p>
    <h2>Twelve vowels</h2>
    <div class="tiles uyir">${VOWELS.map((v,i)=>{const long=[1,3,5,7,8,10,11].includes(i);return `<button type="button" class="tile${long?' long':''}" data-say="${v}"><span class="big" lang="ta">${v}</span><span class="tl">${V_ISO[i]}${V_SP[i]!==V_ISO[i]?' · '+V_SP[i]:''}</span><span class="tag" lang="ta">${long?'நெடில்':'குறில்'}</span></button>`}).join('')}</div>
    <p class="muted small" style="margin-top:10px">${ta('குறில்')} are short; ${ta('நெடில்')}, in colour, are long. ஐ and ஔ count as long.</p>
  </section>

  <section class="sec">
    <p class="eyebrow">${ta('மெய் எழுத்து')} · Consonants</p>
    <h2>Eighteen consonants in three families</h2>
    ${MEI.map(([n,e,cs])=>`<div class="mei-row"><div class="rl"><b lang="ta">${n}</b><span class="muted">${e}</span></div><div class="tiles">${[...cs].map(c=>`<button type="button" class="tile" data-say="${c}"><span class="big" lang="ta">${c}்</span><span class="tl">${C_ISO[c]}</span></button>`).join('')}</div></div>`).join('')}
    <p class="muted small" style="margin-top:6px">Each hard consonant sits above its nasal partner. That is why these pairs travel together in words: ${ta('ங்க ஞ்ச ண்ட ந்த ம்ப ன்ற')}. Borrowed sounds use the grantha letters ${ta('ஜ ஷ ஸ ஹ க்ஷ')}.</p>
  </section>

  <section class="sec">
    <p class="eyebrow">${ta('உயிர்மெய்')} · Combinations</p>
    <h2>Pick a consonant, see all twelve forms</h2>
    <div class="cons-pick" role="group" aria-label="Consonant">${[...'கஙசஞடணதநபமயரலவழளறன'].map(c=>`<button type="button" data-cons="${c}" aria-pressed="${c===selCons}" lang="ta">${c}</button>`).join('')}</div>
    <div class="tiles uyir" id="uyirmei">${uyirmeiTiles(selCons)}</div>
    <p class="muted small" style="margin-top:10px">Most vowel signs are regular. The u and ū signs change shape from letter to letter (${ta('கு சு டு து மு ரு')}), so learn those by sight.</p>
    <details><summary>See all 216 combinations</summary>
      <div class="tablewrap"><table class="grid216"><thead><tr><th></th>${VOWELS.map(v=>`<th lang="ta">${v}</th>`).join('')}</tr></thead><tbody>${[...'கஙசஞடணதநபமயரலவழளறன'].map(c=>`<tr><td lang="ta">${c}்</td>${SIGN_LIST.map(s=>`<td lang="ta">${c+s}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    </details>
  </section>

  <section class="sec">
    <p class="eyebrow">Sounds to watch</p>
    <h2>The pairs that trip people up</h2>
    <div class="tricky">${TRICKY.map(t=>`<div class="trick"><h3 lang="ta">${t.h}</h3><p>${esc(t.t)}</p>${t.ex.map(([w,g])=>`<div class="say-row"><span class="sw" lang="ta">${w}</span><span class="sg"><span class="tl" style="font-style:italic">${esc(iso(w))}</span> · ${esc(g)}</span><button type="button" class="icon spk" data-say="${w}" aria-label="Hear ${w}">${SPK}</button></div>`).join('')}</div>`).join('')}</div>
  </section>

  <section class="sec">
    <p class="eyebrow">${ta('எண்கள்')} · Numerals</p>
    <h2>Tamil numerals</h2>
    <p class="muted">Every lesson's kural number is also written this way, in the corner of the leaf.</p>
    <div class="nums">${[...'௧௨௩௪௫௬௭௮௯'].map((d,i)=>`<div><b lang="ta">${d}</b><span class="tnum">${i+1}</span></div>`).join('')}<div><b lang="ta">௰</b><span class="tnum">10</span></div><div><b lang="ta">௱</b><span class="tnum">100</span></div><div><b lang="ta">௲</b><span class="tnum">1000</span></div></div>
  </section>`;
}
function uyirmeiTiles(c){
  return SIGN_LIST.map((s,i)=>`<button type="button" class="tile${[1,3,5,7,8,10,11].includes(i)?' long':''}" data-say="${c+s}"><span class="big" lang="ta">${c+s}</span><span class="tl">${isoWord(c+s)}</span><span class="eq" lang="ta">${c}் + ${VOWELS[i]}</span></button>`).join('');
}

