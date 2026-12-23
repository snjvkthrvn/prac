/* ───────────── Stage 1: the sounds of the Tirumantiram ─────────────
   The method's order is gross to subtle: the ear and the voice before meaning.
   Every example word here is a foot of the Tirumantiram, with the mantiram it comes from. */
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
// a common Tirumantiram word for each vowel and consonant: [word, gloss, mantiram]
const V_EX=[['அன்பு','love',270],['ஆசை','craving, desire',2615],['இல்லை','there is no …',5],['ஈசன்','the Lord, Shiva',8],['உள்ளம்','the inner mind',1823],['ஊழி','cosmic age, aeon',36],
 ['எல்லாம்','all',51],['ஏழும்','all seven',19],['ஐந்து','five',110],['ஒன்றே','one alone',2104],['ஓசை','sound, resonance',365],null];
const C_EX={'க':['காலை','morning',99],'ங':['அங்கி','fire',216],'ச':['சோதி','radiant light',91],'ஞ':['ஞானம்','direct knowing, wisdom',30],'ட':['உடம்பை','the body',724],'ண':['அண்ணல்','the Great One',12],
 'த':['தெளிவு','clarity',139],'ந':['நந்தி','Nandi, the Guru',61],'ப':['பாசம்','bond, tether',49],'ம':['மந்திரம்','mantra, sacred counsel',69],'ய':['யானை','elephant',2290],'ர':['இரண்டு','two',270],
 'ல':['உலகம்','the world',45],'வ':['வாழ்க','may (it) flourish!',3047],'ழ':['வழி','way, path',1549],'ள':['உள்ளே','within, inside',53],'ற':['அறிய','to know',734],'ன':['தன்னை','oneself',2355]};
// sounds Tamil keeps apart, shown with pairs of feet from the Tirumantiram
const TRICKY=[
 {h:'ல · ள · ழ',t:'Three l sounds. ல: the tongue tip just behind the upper teeth. ள: curl the tip back and touch the roof of the mouth. ழ: curl it further back and do not touch; it is the zh of தமிழ்.',
  ex:[['ஒலியும்','and sound',56],['ஒளியும்','and light',1819],['யால்','by (instrumental)',98],['யாழ்','the lute, harp',1867]]},
 {h:'ர · ற',t:'ர is a light tap. ற is firmer, close to a trill. Doubled, ற்ற sounds like tr, and ன்ற like ndr. One letter separates what is rare from knowing it:',
  ex:[['அரிய','rare, hard to reach',126],['அறிய','to know, realize',734],['தேரும்','examines, seeks',168],['தேறும்','becomes clear',765]]},
 {h:'ந · ன · ண',t:'ந and ன sound nearly alike; ந mostly starts a word and ன sits inside or ends it, as in தன்னை. ண is the curled-back n of அண்ணல்.',
  ex:[['நந்தி','Nandi, the primal Guru',61],['தன்னை','oneself',2355],['அண்ணல்','the Great One',12]]},
 {h:'Short and long',t:'A long vowel is held about twice as long, and it changes the word. Tirumantiram feet that differ only in length:',
  ex:[['கரணம்','inner mental instrument',455],['காரணம்','the cause, source',63],['மற்றும்','and further',318],['மாற்றும்','transforms, dispels',989]]}
];
const SOUND_LESSONS=[
 {id:'s1',ta:'உயிர்',title:'The twelve vowels',d:'Hear and say the vowels, short and long, with a Tirumantiram word for each.'},
 {id:'s2',ta:'மெய்',title:'The eighteen consonants',d:'Hard, soft and in-between: three families, each with Tirumantiram words.'},
 {id:'s3',ta:'உயிர்மெய்',title:'Vowel signs',d:'How a consonant and a vowel join into one letter, and reading Tirumantiram words with them.'},
 {id:'s4',ta:'நுண்ணொலி',title:'Sounds that differ',d:'ல ள ழ, ர ற, ந ன ண and long against short: the pairs that change a word.'},
 {id:'s5',ta:'முதல் மந்திரம்',title:'Your first mantiram aloud',d:'Shadow Mantiram 1 until your voice follows its four-beat pulse, then rebuild it.'}
];
const exWhere=n=>n?` <span class="muted">(Mantiram ${n})</span>`:'';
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
  return{t:'pick',prompt:'How do you read this foot of the Tirumantiram?',big:w,audio:w,noTr:true,opts:o.map(x=>({label:x})),ans:o.indexOf(right),explain:`${ta(w)} is read ${esc(right)}${n?`, as in Mantiram ${n}`:''}.`,key:'sd:w:'+w,strand:'l'};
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
const tileSay=(t,sub,extra)=>`<button type="button" class="tile" data-say="${esc(t)}"><span class="big" lang="ta">${esc(t)}</span><span class="tl">${esc(sub)}</span>${extra||''}</button>`;
const exRow=([w,g,n])=>`<div class="say-row"><span class="sw" lang="ta">${esc(w)}</span><span class="sg"><span class="tl">${esc(isoWord(w))}</span> · ${esc(g)}${exWhere(n)}</span><button type="button" class="icon spk" data-say="${esc(w)}" aria-label="Hear ${esc(w)}">${SPK}</button></div>`;
// the study card that opens each sound lesson
function soundStudyHTML(id){
  if(id==='s1')return `<p class="lede-s">Tamil calls vowels ${ta('உயிர்')}, “life”. Tap each one, listen, and say it back aloud before you go on. Long vowels (${ta('நெடில்')}) are held about twice as long as short ones (${ta('குறில்')}).</p>
    <div class="tiles uyir">${VOWELS.map((v,i)=>tileSay(v,vLab(i),`<span class="tag">${esc(VOWEL_HINT[i])}</span>`)).join('')}</div>
    <h3 class="s-h">In the Tirumantiram</h3><div class="say-list">${V_EX.filter(Boolean).map(x=>exRow(x)).join('')}</div>
    <p class="muted small">${ta('ஔ')} is so rare in classical verse that no foot of the Tirumantiram begins with it.</p>`;
  if(id==='s2')return `<p class="lede-s">Consonants are ${ta('மெய்')}, “body”: a consonant alone carries the dot ${ta('்')}. They come in three families. Tap each, listen, say it.</p>
    ${MEI.map(([n,e,cs])=>`<div class="mei-row"><div class="rl"><b lang="ta">${n}</b><span class="muted">${e}</span></div><div class="tiles">${[...cs].map(c=>tileSay(c+'்',CONS_INFO[c][2])).join('')}</div></div>`).join('')}
    <h3 class="s-h">In the Tirumantiram</h3><div class="say-list">${CONS18.map(c=>exRow(C_EX[c])).join('')}</div>`;
  if(id==='s3'){const c='க',m='ம';return `<p class="lede-s">${ta('உயிர்மெய்')}, “a body with life”: a consonant takes a vowel by adding a sign. Some signs go after the letter, some below it, some before it, and some on both sides.</p>
    <div class="tiles uyir">${SIGN_LIST.map((s,i)=>tileSay(c+s,readOf(c+s),`<span class="eq" lang="ta">${c}் + ${VOWELS[i]}</span>`)).join('')}</div>
    <div class="tiles uyir" style="margin-top:8px">${SIGN_LIST.map((s,i)=>tileSay(m+s,readOf(m+s))).join('')}</div>
    <p class="muted small">The u and ū signs change shape from letter to letter (${ta('கு சு டு து மு ரு')}): learn those by sight. The chart of all 216 is on the script page, linked from the Path.</p>`}
  if(id==='s4')return `<p class="lede-s">These are the sounds that change a word's meaning — such as ${ta('ஒலி')} (sound) and ${ta('ஒளி')} (light), or ${ta('கரணம்')} (mind-instrument) and ${ta('காரணம்')} (cause). Hear each pair more than once.</p>
    <div class="tricky">${TRICKY.map(t=>`<div class="trick"><h3 lang="ta">${esc(t.h)}</h3><p>${taWrap(t.t)}</p>${t.ex.map(exRow).join('')}</div>`).join('')}</div>
    <div class="trick"><h3>Where the tongue goes</h3>
      <svg viewBox="0 0 300 90" style="width:100%;max-width:420px" role="img" aria-label="Tongue positions: dental touching the teeth, retroflex curled to the palate, zh curled back without touching">
        <path d="M10 70 Q80 10 160 18 Q240 24 290 60" fill="none" stroke="currentColor" stroke-width="2"/>
        <circle cx="30" cy="62" r="5" fill="currentColor"/><text x="18" y="86" font-size="9">த teeth</text>
        <circle cx="150" cy="22" r="5" fill="currentColor"/><text x="128" y="86" font-size="9">ள palate, touching</text>
        <circle cx="215" cy="38" r="5" fill="none" stroke="currentColor" stroke-width="2"/><text x="205" y="86" font-size="9">ழ no touch</text>
      </svg>
      <p class="small muted">Schematic only: த touches the teeth, ள curls back and touches the palate, ழ curls back and touches nothing.</p></div>`;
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
const PRON_BEATS=[
 ['கரணம்','mind-instrument',1,'க'],['காரணம்','cause, source',2,'கா'],['மலம்','taint, bond',1,'ம'],['மாலை','garland, evening',2,'மா'],['விடு','let go, release',1,'வி'],['வீடு','liberation, home',2,'வீ'],
 ['ஒலி','sound',1,'லி'],['ஒல்லி','slender',2,'ல்லி'],['பனி','dew',1,'னி'],['பன்னி','pondering, repeating',2,'ன்னி']];
const PRON_REC=[
 {sid:'dental',name:'Dental த',cue:'Tongue tip touches the back of your upper teeth. No puff of air.',words:[['தமிழ்','Tamil'],['தெளிவு','clarity'],['தத்துவம்','principle, reality']]},
 {sid:'retro',name:'Retroflex ladder ல → ள → ழ',cue:'ல: tip just behind the teeth. ள: curl the tip back and touch the roof. ழ: curl further back and do not touch.',words:[['ஒலி','sound'],['ஒளி','light'],['உள்ளம்','inner mind'],['வழி','way, path'],['வாழ்க','may it flourish!']]},
 {sid:'length',name:'Long vowels',cue:'Short = one beat, long = two full beats. Never glide or shorten the long one.',words:[['காரணம்','cause'],['வீடு','liberation, home'],['ஆனந்தம்','bliss, joy']]},
 {sid:'gem',name:'Double consonants',cue:'The silence on the closed consonant is the sound: close, hold one extra beat, release.',words:[['உள்ளம்','inner mind'],['சித்தம்','chittam, mind-field']]}];
function pronQueue(){
  const ex=[];
  if(canListen()){const ws=TRICKY[0].ex.map(e=>e[0]);shuffle(ws).slice(0,3).forEach(w=>ex.push(exPairHear(w,ws.filter(x=>x!==w))))}
  PRON_BEATS.forEach(([w,g,b,m])=>ex.push({t:'beats',target:w,gloss:g,beats:b,mark:m,strand:'l',noRetry:true}));
  const due=new Set(soundDue()),tagSid={length:'length',retroflex:'retro',dental:'dental',puff:'dental'};
  const topTag=Object.entries(state.acc||{}).sort((a,b)=>b[1].n-a[1].n)[0];
  const rank=s=>due.has(s.sid)?0:topTag&&tagSid[topTag[0]]===s.sid?1:!state.snd[s.sid]?2:3;
  [...PRON_REC].sort((a,b)=>rank(a)-rank(b)).forEach(s=>s.words.forEach(([w,g])=>ex.push({t:'record',target:w,gloss:g,sid:s.sid,sname:s.name,cue:s.cue,strand:'l',noRetry:true})));
  [['தெளிவு','clarity','dental'],['வாழ்க','may it flourish','retro'],['ஆனந்தம்','bliss','length']].forEach(([w,g,sid])=>ex.push({t:'shadow',target:w,gloss:g,sid,strand:'l',noRetry:true}));
  return ex;
}

// what the teach-back compares your words against
const SOUND_SUMMARY={
 s1:'Twelve vowels: six short and long pairs (அ ஆ, இ ஈ, உ ஊ, எ ஏ, ஒ ஓ) plus ஐ and ஔ. A long vowel is held about twice as long.',
 s2:'Eighteen consonants in three families: hard க ச ட த ப ற, soft ங ஞ ண ந ம ன, in between ய ர ல வ ழ ள. A consonant alone carries the dot ்.',
 s3:'A consonant takes a vowel by adding a sign: after it (கா கி கீ), below it (கு கூ), before it (கெ கே கை), or on both sides (கொ கோ கௌ).',
 s4:'ல ள ழ: tongue behind the teeth, curled back touching, curled back not touching (ஒலி sound, ஒளி light, வழி way). ர is a tap, ற firmer (அரிய rare, அறிய to know). Long vowels change the word: கரணம் instrument, காரணம் cause.',
 s5:'Mantiram 1: ஒன்றவன் தானே இரண்டவன் இன்னருள் / நின்றனன் மூன்றினுள் நான்குணர்ந் தான்ஐந்து / வென்றனன் ஆறு விரிந்தனன் ஏழும்பர்ச் / சென்றனன் தானிருந் தான்உணர்ந் தெட்டே.'
};
