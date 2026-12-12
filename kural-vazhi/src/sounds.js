/* ───────────── Stage 1: the sounds of the Kural ─────────────
   The method's order is gross to subtle: the ear and the voice before meaning.
   Every example word here is a foot of the Kural, with the kural it comes from. */
const VOWEL_HINT=['like the a in “about”','like the a in “father”','like the i in “sit”','like the ee in “see”','like the u in “put”','like the oo in “pool”','like the e in “set”','like the a in “gate”','like the i in “kite”','like the o in “obey”','like the o in “go”','like the ow in “cow”'];
const VPART={0:1,1:0,2:3,3:2,4:5,5:4,6:7,7:6,8:11,11:8,9:10,10:9};
const CONS18=[...'கஙசஞடணதநபமயரலவழளறன'];
const CONS_INFO={
 'க':['k','k or g','k/g'],'ங':['ṅ','ng','ng'],'ச':['c','s or ch','s/ch'],'ஞ':['ñ','ny','ny'],
 'ட':['ṭ','curled-back t or d','ṭ/ḍ'],'ண':['ṇ','curled-back n','ṇ'],'த':['t','th or dh, tongue on the teeth','th/dh'],'ந':['n','n, mostly at the start of words','n'],
 'ப':['p','p or b','p/b'],'ம':['m','m','m'],'ய':['y','y','y'],'ர':['r','r, a light tap','r'],
 'ல':['l','l, tongue behind the teeth','l'],'வ':['v','v','v'],'ழ':['ḻ','zh, the tongue curled back without touching','zh'],'ள':['ḷ','curled-back l','ḷ'],
 'ற':['ṟ','r, firm and trilled','ṟ'],'ன':['ṉ','n, inside or at the end of words','n']};
const CONFUSE=[['ல','ள','ழ'],['ந','ன','ண'],['ர','ற'],['ட','த']];
const MEI=[['வல்லினம்','hard','கசடதபற'],['மெல்லினம்','soft, nasal','ஙஞணநமன'],['இடையினம்','in between','யரலவழள']];
const vLab=i=>V_SP[i]===V_ISO[i]?V_SP[i]:`${V_SP[i]} · ${V_ISO[i]}`;
const idx=n=>[...Array(n).keys()];
// a common Kural word for each vowel and consonant: [word, gloss, kural]
const V_EX=[['அரிது','is rare, is hard',7],['ஆக்கம்','gain, prosperity',31],['இல்லை','there is no …',32],['ஈதல்','giving',223],['உலகு','the world',1],['ஊக்கம்','zeal, energy',498],
 ['எல்லா','all',260],['ஏதம்','harm',136],['ஐயம்','doubt',845],['ஒருவன்','a man, one person',181],['ஓம்பல்','cherishing, guarding',43],null];
const C_EX={'க':['கல்வி','learning',383],'ங':['ஆங்கே','right there',788],'ச':['செல்வம்','wealth',241],'ஞ':['ஞாலம்','the world',484],'ட':['நட்பு','friendship',788],'ண':['கண்','eye',573],
 'த':['தாய்','mother',69],'ந':['நன்று','good',108],'ப':['பொருள்','thing, meaning, wealth',751],'ம':['மக்கள்','children',66],'ய':['யாழினிது','the harp is sweet',66],'ர':['அரிது','is rare',7],
 'ல':['உலகு','the world',1],'வ':['வழி','way',846],'ழ':['மழலைச்சொல்','a baby\'s babble',66],'ள':['உள்ளம்','the mind',592],'ற':['அறம்','virtue',35],'ன':['மன்னவன்','the king',388]};
// sounds Tamil keeps apart, shown with pairs of feet from the Kural
const TRICKY=[
 {h:'ல · ள · ழ',t:'Three l sounds. ல: the tongue tip just behind the upper teeth. ள: curl the tip back and touch the roof of the mouth. ழ: curl it further back and do not touch; it is the zh of தமிழ்.',
  ex:[['வலி','strength',1131],['வழி','way',846],['புகல்','refuge, entering',144],['புகழ்','fame',156]]},
 {h:'ர · ற',t:'ர is a light tap. ற is firmer, close to a trill. Doubled, ற்ற sounds like tr, and ன்ற like ndr. One letter separates a tool from a virtue:',
  ex:[['அரம்','a file (the tool)',567],['அறம்','virtue',35]]},
 {h:'ந · ன · ண',t:'ந and ன sound nearly alike; ந mostly starts a word and ன ends it, as in மன்னவன். ண is the curled-back n of கண் “eye”.',
  ex:[['நன்று','good',108],['மன்னவன்','the king',388],['கண்','eye',573]]},
 {h:'Short and long',t:'A long vowel is held about twice as long, and it changes the word. Kural feet that differ only in length:',
  ex:[['குற்றம்','a fault',433],['கூற்றம்','death',269],['குடி','the family, the people',542],['கூடி','having come together',765]]}
];
const SOUND_LESSONS=[
 {id:'s1',ta:'உயிர்',title:'The twelve vowels',d:'Practise short and long vowels with words from the Kural.'},
 {id:'s2',ta:'மெய்',title:'The eighteen consonants',d:'Hard, soft and in-between: three families, each with Kural words.'},
 {id:'s3',ta:'உயிர்மெய்',title:'Vowel signs',d:'How a consonant and a vowel join into one letter, and reading Kural words with them.'},
 {id:'s4',ta:'நுண்ணொலி',title:'Sounds that differ',d:'ல ள ழ, ர ற, ந ன ண and long against short: the pairs that change a word.'},
 {id:'s5',ta:'முதற்குறள்',title:'Your first kural aloud',d:'Shadow Kural 1 until your voice follows it, then read each foot yourself.'}
];
const exWhere=n=>n?` <span class="muted">(Kural ${n})</span>`:'';
// readings for a word with one confusable letter or one vowel length changed: wrong answers that teach
function soundVariants(w){
  const out=new Set(),ch=[...w];
  ch.forEach((c,i)=>{
    CONFUSE.forEach(g=>{if(g.includes(c))g.forEach(o=>{if(o!==c){const v=ch.slice();v[i]=o;out.add(v.join(''))}})});
    const L={'ா':'','ி':'ீ','ீ':'ி','ு':'ூ','ூ':'ு','ெ':'ே','ே':'ெ','ொ':'ோ','ோ':'ொ'};
    if(L[c]!==undefined){const v=ch.slice();v[i]=L[c];out.add(v.join(''))}
  });
  out.delete(w);return [...out];
}
const readOf=w=>prefs.tr==='iso'?isoWord(w):spokenWord(w);
function exVowel(i){
  const right=vLab(i),o=optsFrom(right,[vLab(VPART[i]),...shuffle(idx(12).map(vLab))],x=>x);
  return{t:'pick',prompt:'How does this vowel sound?',big:VOWELS[i],audio:VOWELS[i],noTr:true,opts:o.map(x=>({label:x})),ans:o.indexOf(right),
    explain:`${ta(VOWELS[i])} sounds ${esc(VOWEL_HINT[i])}.`,key:'sd:v:'+i,strand:'l'};
}
function exVowelHear(i){
  const o=optsFrom(VOWELS[i],[VOWELS[VPART[i]],...shuffle(VOWELS)],x=>x);
  return{t:'pick',prompt:'Tap the vowel you hear',audioOnly:true,audio:VOWELS[i],voice:pick(ttsVoices),noTr:true,opts:o.map(x=>({label:x,lang:'ta'})),ans:o.indexOf(VOWELS[i]),explain:`That was ${ta(VOWELS[i])}, ${esc(vLab(i))}.`,strand:'l'};
}
function exCons(c){
  const right=CONS_INFO[c][1],grp=(CONFUSE.find(g=>g.includes(c))||[]).filter(x=>x!==c);
  const o=optsFrom(right,[...shuffle(grp),...shuffle(CONS18)].map(x=>CONS_INFO[x][1]),x=>x);
  return{t:'pick',prompt:'How does this consonant sound?',big:c+'்',audio:c,noTr:true,opts:o.map(x=>({label:x})),ans:o.indexOf(right),explain:`${ta(c+'்')} is ${esc(right)}.`,key:'sd:c:'+c,strand:'l'};
}
function exFamily(c){
  const fam=MEI.findIndex(m=>m[2].includes(c)),o=[0,1,2];
  return{t:'pick',prompt:`Which family is ${ta(c+'்')} in?`,opts:o.map(i=>({label:`${MEI[i][0]} · ${MEI[i][1]}`})),ans:fam,explain:`${ta(c+'்')} is ${ta(MEI[fam][0])}, ${esc(MEI[fam][1])}: ${ta(MEI[fam][2].split('').join(' '))}.`,key:'sd:f:'+c,strand:'l'};
}
function exSyl(c,i){
  const s=c+SIGN_LIST[i],right=readOf(s),cand=[...shuffle(idx(12)).map(j=>c+SIGN_LIST[j]),...shuffle(CONS18).map(x=>x+SIGN_LIST[i])].map(readOf);
  const o=optsFrom(right,cand,x=>x);
  return{t:'pick',prompt:'How do you read this letter?',big:s,audio:s,noTr:true,opts:o.map(x=>({label:x})),ans:o.indexOf(right),explain:`${ta(s)} is ${ta(c+'்')} + ${ta(VOWELS[i])}: ${esc(right)}.`,key:`sd:s:${c}:${i}`,strand:'l'};
}
function exWordRead(w,n){
  const right=readOf(w),cand=[...soundVariants(w).map(readOf),...shuffle(V_EX.filter(Boolean).map(x=>x[0])).map(readOf)];
  const o=optsFrom(right,cand,x=>x);
  return{t:'pick',prompt:'How do you read this foot of the Kural?',big:w,audio:w,noTr:true,opts:o.map(x=>({label:x})),ans:o.indexOf(right),explain:`${ta(w)} is read ${esc(right)}${n?`, as in Kural ${n}`:''}.`,key:'sd:w:'+w,strand:'l'};
}
// the precise reading tells ல ள ழ and the rest apart, so a learner must find the right spelling
function exSpell(w){
  const vs=soundVariants(w).filter(v=>isoWord(v)!==isoWord(w)),o=optsFrom(w,shuffle(vs),x=>isoWord(x));
  if(o.length<3)return null;
  return{t:'pick',prompt:`Which one is read <em>${esc(isoWord(w))}</em>?`,opts:o.map(x=>({label:x,lang:'ta'})),ans:o.indexOf(w),explain:`${ta(w)} is <em>${esc(isoWord(w))}</em>.`,key:'sd:sp:'+w,strand:'l'};
}
function exPairHear(w,alts){
  const o=optsFrom(w,shuffle(alts),x=>x);
  return{t:'pick',prompt:'Tap the word you hear',audioOnly:true,audio:w,voice:pick(ttsVoices),noTr:true,opts:o.map(x=>({label:x,lang:'ta'})),ans:o.indexOf(w),explain:`That was ${ta(w)}, <em>${esc(isoWord(w))}</em>.`,strand:'l'};
}
function exFromSd(key){
  const p=key.split(':');
  try{
    if(p[1]==='v')return exVowel(+p[2]);
    if(p[1]==='c')return exCons(p[2]);
    if(p[1]==='f')return exFamily(p[2]);
    if(p[1]==='s')return exSyl(p[2],+p[3]);
    if(p[1]==='w')return exWordRead(p[2]);
    if(p[1]==='sp')return exSpell(p[2]);
  }catch(e){}
  return null;
}
const tileSay=(t,sub,extra,selected)=>`<button type="button" class="tile" data-say="${esc(t)}"${selected==null?'':` data-pl="sound" aria-pressed="${selected===t}"`}><span class="big" lang="ta">${esc(t)}</span><span class="tl">${esc(sub)}</span>${extra||''}</button>`;
const exRow=([w,g,n])=>`<div class="say-row"><span class="sw" lang="ta">${esc(w)}</span><span class="sg"><span class="tl">${esc(isoWord(w))}</span> · ${esc(g)}${exWhere(n)}</span><button type="button" class="icon spk" data-say="${esc(w)}" aria-label="Hear ${esc(w)}">${SPK}</button></div>`;
function soundExample(letter){
  const i=VOWELS.indexOf(letter),vowel=i!==-1;
  const hint=vowel?VOWEL_HINT[i]:CONS_INFO[letter[0]][1];
  const example=vowel?V_EX[i]:C_EX[letter[0]];
  const title=`<p class="sound-hint"><b lang="ta">${esc(letter)}</b> ${esc(hint)}</p>`;
  if(!example)return title+`<p class="small">No foot of the Kural begins with ${ta('ஔ')}. Say <em>au</em> slowly.</p>`;
  const [word,gloss,n]=example;
  return title+`<div class="sound-word">
    <span><b lang="ta">${esc(word)}</b>${prefs.tr==='off'?'':` <span class="tr">${esc(readOf(word))}</span>`}</span>
    <span class="small">${esc(gloss)} · Kural ${n}</span>
    <button type="button" class="icon spk" data-say="${esc(word)}" aria-label="Hear ${esc(word)}">${SPK}</button>
  </div>`;
}
// Tapping a letter always gives a visual example, even on devices without a Tamil voice.
function soundStudyHTML(id,selected){
  if(id==='s1'||id==='s2'){
    const vowels=id==='s1',letter=selected||(vowels?'அ':'க்');
    const intro=vowels?`Tamil calls vowels ${ta('உயிர்')}, “life”. Hold long vowels for twice as long as short ones.`:
      `Tamil calls consonants ${ta('மெய்')}, “body”. A dot above a letter marks a consonant on its own.`;
    const grid=vowels?`<div class="tiles uyir">${VOWELS.map((v,i)=>tileSay(v,vLab(i),`<span class="tag">${[0,2,4,6,9].includes(i)?'short':'long'}</span>`,letter)).join('')}</div>`:
      MEI.map(([n,e,cs])=>`<div class="mei-row"><div class="rl"><b lang="ta">${n}</b><span class="muted">${e}</span></div><div class="tiles">${[...cs].map(c=>tileSay(c+'்',CONS_INFO[c][2],'',letter)).join('')}</div></div>`).join('');
    return `<p class="lede-s">${intro} ${voiceText('Tap a letter to hear it and see an example.','Choose a letter, then say the example aloud.')}</p>
      ${grid}
      <div id="soundExample" class="sound-example" aria-live="polite" aria-atomic="true">${soundExample(letter)}</div>
      <details><summary>All examples from the Kural</summary><div class="say-list">${(vowels?V_EX.filter(Boolean):CONS18.map(c=>C_EX[c])).map(exRow).join('')}</div></details>`;
  }
  if(id==='s3'){const c='க',m='ம';return `<p class="lede-s">${ta('உயிர்மெய்')}, “a body with life”: a consonant takes a vowel by adding a sign. Some signs go after the letter, some below it, some before it, and some on both sides.</p>
    <div class="tiles uyir">${SIGN_LIST.map((s,i)=>tileSay(c+s,readOf(c+s),`<span class="eq" lang="ta">${c}் + ${VOWELS[i]}</span>`)).join('')}</div>
    <div class="tiles uyir" style="margin-top:8px">${SIGN_LIST.map((s,i)=>tileSay(m+s,readOf(m+s))).join('')}</div>
    <p class="muted small">The u and ū signs change shape from letter to letter (${ta('கு சு டு து மு ரு')}): learn those by sight. The chart of all 216 is on the script page, linked from the Path.</p>`}
  if(id==='s4')return `<p class="lede-s">One sound can change a word’s meaning. ${voiceText('Listen to each pair twice and repeat it aloud.','Read each pair aloud and notice where your tongue moves.')}</p>
    <div class="tricky">${TRICKY.map(t=>`<div class="trick"><h3 lang="ta">${esc(t.h)}</h3><p>${taWrap(t.t)}</p>${t.ex.map(exRow).join('')}</div>`).join('')}</div>
    <div class="trick"><h3>Where the tongue goes</h3>
      <svg viewBox="0 0 300 90" style="width:100%;max-width:420px" role="img" aria-label="Tongue positions: dental touching the teeth, retroflex curled to the palate, zh curled back without touching">
        <path d="M10 70 Q80 10 160 18 Q240 24 290 60" fill="none" stroke="currentColor" stroke-width="2"/>
        <circle cx="30" cy="62" r="5" fill="currentColor"/><text x="18" y="86" font-size="9">த teeth</text>
        <circle cx="150" cy="22" r="5" fill="currentColor"/><text x="128" y="86" font-size="9">ள palate, touching</text>
        <circle cx="215" cy="38" r="5" fill="none" stroke="currentColor" stroke-width="2"/><text x="205" y="86" font-size="9">ழ no touch</text>
      </svg>
      <p class="small muted">Schematic only: த touches the teeth, ள curls back and touches the palate, ழ curls back and touches nothing.</p></div>`;
  if(id==='s5'){
    const K=kuralAt(1);
    return `<p class="lede-s">Read Kural 1 one foot (${ta('சீர்')}) at a time.${voiceText(' Tap the speaker to hear each foot.','')} On the next screen, join them into two lines.</p>
      ${K.lines.map((line,i)=>`<h3 class="s-h">Line ${i+1}</h3><div class="say-list">${line.map((c,j)=>`<div class="say-row">
        <span class="sw" lang="ta">${esc(c)}</span>
        <span class="sg tr">${prefs.tr==='off'?'':esc(tr(K.raw[i][j]))}</span>
        <button type="button" class="icon spk" data-say="${esc(c)}" aria-label="Hear ${esc(c)}">${SPK}</button></div>`).join('')}</div>`).join('')}`;
  }
  return '';
}
// the questions of each sound lesson; listening ones only where the device can speak Tamil
function soundExercises(id){
  const ex=[],hear=canListen();
  if(id==='s1'){shuffle(idx(12)).slice(0,6).forEach(i=>ex.push(exVowel(i)));if(hear)shuffle(idx(11)).slice(0,3).forEach(i=>ex.push(exVowelHear(i)));shuffle(V_EX.filter(Boolean)).slice(0,3).forEach(x=>ex.push(exWordRead(x[0],x[2])))}
  else if(id==='s2'){shuffle(CONS18).slice(0,6).forEach(c=>ex.push(exCons(c)));shuffle(CONS18).slice(0,2).forEach(c=>ex.push(exFamily(c)));shuffle(CONS18).slice(0,3).forEach(c=>ex.push(exWordRead(C_EX[c][0],C_EX[c][2])))}
  else if(id==='s3'){shuffle(CONS18).slice(0,6).forEach(c=>ex.push(exSyl(c,1+Math.floor(Math.random()*11))));shuffle(Object.values(C_EX)).slice(0,4).forEach(x=>ex.push(exWordRead(x[0],x[2])))}
  else if(id==='s4'){const ws=TRICKY.flatMap(t=>t.ex.map(e=>e[0]));shuffle(ws).forEach(w=>{const e=exSpell(w);if(e&&ex.length<6)ex.push(e)});
    if(hear)TRICKY.forEach(t=>{const w=pick(t.ex)[0],alts=t.ex.map(e=>e[0]).filter(x=>x!==w);ex.push(exPairHear(w,alts.concat(soundVariants(w))))});
    shuffle(ws).slice(0,2).forEach(w=>ex.push(exWordRead(w)))}
  else if(id==='s5'){const K=kuralAt(1);shuffle(K.cirs).slice(0,4).forEach(c=>ex.push(exWordRead(c,1)));ex.push(exKOrder(K,false));ex.push(exKOrder(K,true))}
  return ex.filter(Boolean);
}
/* ───────────── Pronunciation Lab: produce, record, compare ─────────────
   Perception first (hear the contrast), then beats (length and doubling are timing),
   then your own voice against the model. Recording stays on this device. */
// [word, gloss, beats, marked part] — beats = how long the marked part lasts: vowel length, or held closure for a double consonant
const PRON_BEATS=[
 ['கல்','stone',1,'க'],['கால்','leg',2,'கா'],['பல','many',1,'ப'],['பால்','milk',2,'பா'],['விடு','leave, release',1,'வி'],['வீடு','house',2,'வீ'],
 ['கனி','fruit',1,'னி'],['கன்னி','young, unmarried',2,'ன்னி'],['படி','step, read!',1,'டி'],['பட்டி','village, list',2,'ட்டி']];
// [word, gloss] per target sound; the retroflex set is a ladder: ல (tip forward) → ள (curled, touching) → ழ (curled, not touching)
const PRON_REC=[
 {sid:'dental',name:'Dental த',cue:'Tongue tip touches the back of your upper teeth. No puff of air.',words:[['தமிழ்','Tamil'],['அதிகம்','much, more'],['தாய்','mother']]},
 {sid:'retro',name:'Retroflex ladder ல → ள → ழ',cue:'ல: tip just behind the teeth. ள: curl the tip back and touch the roof. ழ: curl further back and do not touch.',words:[['பல','many'],['அளவு','measure'],['ஒளி','light'],['பழம்','fruit'],['வாழ்வு','life']]},
 {sid:'length',name:'Long vowels',cue:'Short = one beat, long = two full beats. Never glide or shorten the long one.',words:[['கால்','leg'],['வீடு','house'],['பால்','milk']]},
 {sid:'gem',name:'Double consonants',cue:'The silence on the closed consonant is the sound: close, hold one extra beat, release.',words:[['கன்னி','young, unmarried'],['பட்டி','village, list']]}];
function pronQueue(){
  const ex=[];
  if(canListen()){const ws=TRICKY[0].ex.map(e=>e[0]);shuffle(ws).slice(0,3).forEach(w=>ex.push(exPairHear(w,ws.filter(x=>x!==w))))}
  PRON_BEATS.forEach(([w,g,b,m])=>ex.push({t:'beats',target:w,gloss:g,beats:b,mark:m,strand:'l',noRetry:true}));
  // due sounds first, then never drilled, then the rest; accent tags pull their sound forward too
  const due=new Set(soundDue()),tagSid={length:'length',retroflex:'retro',dental:'dental',puff:'dental'};
  const topTag=Object.entries(state.acc||{}).sort((a,b)=>b[1].n-a[1].n)[0];
  const rank=s=>due.has(s.sid)?0:topTag&&tagSid[topTag[0]]===s.sid?1:!state.snd[s.sid]?2:3;
  [...PRON_REC].sort((a,b)=>rank(a)-rank(b)).forEach(s=>s.words.forEach(([w,g])=>ex.push({t:'record',target:w,gloss:g,sid:s.sid,sname:s.name,cue:s.cue,strand:'l',noRetry:true})));
  [['தமிழ்','Tamil','dental'],['வாழ்வு','life','retro'],['கால்','leg','length']].forEach(([w,g,sid])=>ex.push({t:'shadow',target:w,gloss:g,sid,strand:'l',noRetry:true}));
  return ex;
}

// what the teach-back compares your words against
const SOUND_SUMMARY={
 s1:'Tamil has five short and long pairs (அ ஆ, இ ஈ, உ ஊ, எ ஏ, ஒ ஓ) plus ஐ and ஔ. A long vowel is held about twice as long.',
 s2:'Eighteen consonants in three families: hard க ச ட த ப ற, soft ங ஞ ண ந ம ன, in between ய ர ல வ ழ ள. A consonant alone carries the dot ்.',
 s3:'A consonant takes a vowel by adding a sign: after it (கா கி கீ), below it (கு கூ), before it (கெ கே கை), or on both sides (கொ கோ கௌ).',
 s4:'ல ள ழ: tongue behind the teeth, curled back touching, curled back not touching. ர is a tap, ற firmer. ந starts words, ன ends them, ண is curled back. Long vowels change the word: குற்றம் a fault, கூற்றம் death.',
 s5:'Kural 1: அகர முதல எழுத்தெல்லாம் ஆதி / பகவன் முதற்றே உலகு.'
};
