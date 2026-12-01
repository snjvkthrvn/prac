/* ───────────── basics ───────────── */
const bDone=id=>nodeDone(id);
const bCount=()=>BASICS.filter(B=>bDone(B.id)).length;
const tw=w=>`<span lang="ta">${esc(w)}</span> <span class="tr">${esc(tr(w))}</span>`;
const spkBtn=w=>`<button type="button" class="icon spk" data-say="${esc(w)}" aria-label="Hear ${esc(w)}">${SPK}</button>`;
const VOWEL_HINT=['like the a in “about”','like the a in “father”','like the i in “sit”','like the ee in “see”','like the u in “put”','like the oo in “pool”','like the e in “set”','like the a in “gate”','like the i in “kite”','like the o in “obey”','like the o in “go”','like the ow in “cow”'];
const VPART={0:1,1:0,2:3,3:2,4:5,5:4,6:7,7:6,8:11,11:8,9:10,10:9};
const CONS18=[...'கஙசஞடணதநபமயரலவழளறன'];
const CONS_INFO={
 'க':['k','k or g','k/g'],'ங':['ṅ','ng','ng'],'ச':['c','s or ch','s/ch'],'ஞ':['ñ','ny','ny'],
 'ட':['ṭ','curled-back t or d','ṭ/ḍ'],'ண':['ṇ','curled-back n','ṇ'],'த':['t','th or dh, tongue on the teeth','th/dh'],'ந':['n','n, mostly at the start of words','n'],
 'ப':['p','p or b','p/b'],'ம':['m','m','m'],'ய':['y','y','y'],'ர':['r','r, a light tap','r'],
 'ல':['l','l, tongue behind the teeth','l'],'வ':['v','v','v'],'ழ':['ḻ','zh, as in தமிழ்','zh'],'ள':['ḷ','curled-back l','ḷ'],
 'ற':['ṟ','r, strong and trilled','ṟ'],'ன':['ṉ','n, inside or at the end of words','n']};
const CONFUSE=[['ல','ள','ழ'],['ந','ன','ண'],['ர','ற'],['ட','த'],['ங','ஞ','ண'],['க','ச','ப'],['ம','வ','ய']];
const TD_CARD={h:'ட · த',t:'ட: curl the tongue back, like the t of Indian English. த: the tongue touches the back of the upper teeth, softer than an English t.',ex:[['பட்டம்','kite'],['பத்து','ten'],['வீடு','house']]};
const BWORDS=[["அம்மா","mother"],["அப்பா","father"],["வணக்கம்","hello"],["நன்றி","thank you"],["தண்ணீர்","water"],["சாப்பாடு","food, a meal"],["வீடு","house, home"],["பள்ளி","school"],["புத்தகம்","book"],["மரம்","tree"],["பூ","flower"],["நாய்","dog"],["பூனை","cat"],["கடல்","sea"],["மழை","rain"],["தமிழ்","Tamil"],["பெயர்","name"],["நண்பன்","friend"],["காலை","morning"],["இரவு","night"],["பசி","hunger"],["தங்கம்","gold"],["பத்து","ten"],["பச்சை","green"],["சிவப்பு","red"],["கண்","eye"],["தலை","head"],["வேலை","work, a job"],["ஊர்","hometown"],["மகன்","son"],["பந்து","ball"],["அம்பு","arrow"]];
const PRON=[["நான்","I","ஏன்"],["நீ","you (to a friend, child or younger relative)","ஆய்"],["நீங்கள்","you (polite, or more than one)","ஈர்கள்"],["அவன்","he","ஆன்"],["அவள்","she","ஆள்"],["அவர்","he or she (respectful)","ஆர்"],["அது","it","அது"],["நாங்கள்","we (not including you)","ஓம்"],["நாம்","we (including you)","ஓம்"],["அவர்கள்","they","ஆர்கள்"]];
const SUBJ=["I","you","you","he","she","he/she","it","we","we","they"];
const VERBS=[["படி","study, read",["படித்த்","படிக்கிற்","படிப்ப்"],"படிக்கும்"],["வா","come",["வந்த்","வருகிற்","வருவ்"],"வரும்"],["போ","go",["போன்","போகிற்","போவ்"],"போகும்"],["சாப்பிடு","eat",["சாப்பிட்ட்","சாப்பிடுகிற்","சாப்பிடுவ்"],"சாப்பிடும்"],["செய்","do",["செய்த்","செய்கிற்","செய்வ்"],"செய்யும்"]];
const VEN=[["study","studied","studies"],["come","came","comes"],["go","went","goes"],["eat","ate","eats"],["do","did","does"]];
const TENSES=["past","present","future"];
const B5SENTS=[["நான் தமிழ் படிக்கிறேன்.","I · Tamil · study","I study Tamil."],["அவள் வீட்டுக்குப் போனாள்.","she · to home · went","She went home."],["அப்பா நாளைக்கு வருவார்.","Appa · tomorrow · will come","Appa will come tomorrow."],["நாங்கள் சாப்பாடு சாப்பிட்டோம்.","we · a meal · ate","We had a meal."]];
const CASES=[
 ["-ஐ","the object (what is acted on)","பாலைக் குடி","drink the milk","மகனை (Kural 69)"],
 ["-ஆல்","by, with (a tool), because of","கையால் எழுது","write by hand","-ஆன் in பயத்தலான் (Kural 202)"],
 ["-ஓடு, -உடன்","together with","அம்மாவோடு வா","come with Amma",""],
 ["-க்கு","to, for","வீட்டுக்குப் போ","go home","பிறர்க்கு (Kural 72)"],
 ["-இல்","in, at, on","வீட்டில் இரு","stay at home","-உள் in செல்வத்துள் (Kural 411)"],
 ["-இலிருந்து","from (a place)","ஊரிலிருந்து வந்தேன்","I came from my hometown",""],
 ["-இன், -உடைய","of, 's","தமிழின் அழகு","the beauty of Tamil","அன்பின் (Kural 80)"],
 ["-இடம்","to, with (a person)","அப்பாவிடம் சொல்","tell Appa",""]];
const CSENT=[
 ["நான் ___ போகிறேன்.","I am going home.","வீட்டுக்கு",["வீட்டில்","வீட்டை","வீட்டால்"]],
 ["பறவை ___ இருக்கிறது.","The bird is in the tree.","மரத்தில்",["மரத்தை","மரத்துக்கு","மரத்தால்"]],
 ["அவள் ___ படித்தாள்.","She read the book.","புத்தகத்தை",["புத்தகத்தில்","புத்தகத்துக்கு","புத்தகத்தோடு"]],
 ["___ எழுது.","Write with a pen.","பேனாவால்",["பேனாவை","பேனாவுக்கு","பேனாவில்"]],
 ["நான் ___ வந்தேன்.","I came with Amma.","அம்மாவோடு",["அம்மாவை","அம்மாவுக்கு","அம்மாவால்"]],
 ["இது ___ புத்தகம்.","This is my friend's book.","நண்பனுடைய",["நண்பனை","நண்பனுக்கு","நண்பனால்"]],
 ["அவர் ___ வந்தார்.","He came from Chennai.","சென்னையிலிருந்து",["சென்னைக்கு","சென்னையில்","சென்னையை"]],
 ["___ பணம் கொடு.","Give him money.","அவனுக்கு",["அவனை","அவனால்","அவனோடு"]],
 ["___ சொல்.","Tell Appa.","அப்பாவிடம்",["அப்பாவால்","அப்பாவில்","அப்பாவோடு"]]];
const RULES=["a final உ drops before a vowel","a glide (ய் or வ்) joins two vowels","a hard consonant doubles","a final consonant changes"];
const JOINS=[
 ["எழுத்து","எல்லாம்","எழுத்தெல்லாம்",["எழுத்துஎல்லாம்","எழுத்துவெல்லாம்","எழுத்தல்லாம்"],0],
 ["காசு","இல்லை","காசில்லை",["காசுஇல்லை","காசுவில்லை","காசல்லை"],0],
 ["கனி","இருப்ப","கனியிருப்ப",["கனிவிருப்ப","கனிருப்ப","கனிஇருப்ப"],1],
 ["உள","ஆக","உளவாக",["உளயாக","உளாக","உளஆக"],1],
 ["அ","பொருள்","அப்பொருள்",["அபொருள்","அம்பொருள்","அவ்பொருள்"],2],
 ["பாலை","குடி","பாலைக் குடி",["பாலை குடி","பாலைங் குடி","பாலக் குடி"],2],
 ["கல்","க","கற்க",["கல்க","கள்க","கக்க"],3],
 ["மணல்","கேணி","மணற்கேணி",["மணல்கேணி","மணட்கேணி","மணக்கேணி"],3],
 ["செல்வத்துள்","செல்வம்","செல்வத்துட் செல்வம்",["செல்வத்துற் செல்வம்","செல்வத்துச் செல்வம்","செல்வத்துண் செல்வம்"],3],
 ["நன்னயம்","செய்து","நன்னயஞ் செய்து",["நன்னயங் செய்து","நன்னயந் செய்து","நன்னயச் செய்து"],3]];
function joinTa(stem,end){return stem.slice(0,-1)+SIGN_LIST[V_IND[end[0]]]+end.slice(1)}
function vform(pi,vi,ti){return PRON[pi][2]==='அது'&&ti===2?null:joinTa(VERBS[vi][2][ti],PRON[pi][2])}
function veng(pi,vi,ti){const s=SUBJ[pi],v=VEN[vi];return ti===0?`${s} ${v[1]}`:ti===1?`${s} ${[3,4,5,6].includes(pi)?v[2]:v[0]}`:`${s} will ${v[0]}`}
function readVariants(sp){
  const sw=[['kk','gg'],['g','k'],['k','g'],['dh','th'],['th','dh'],['d','t'],['t','d'],['b','p'],['p','b'],['ch','s'],['s','ch'],['zh','l'],['ndr','nr'],['tr','tt'],['aa','a'],['ee','i'],['oo','u'],['ē','e']];
  const out=new Set();
  for(const [a,b] of sw){let i=sp.indexOf(a);while(i>=0){const v=sp.slice(0,i)+b+sp.slice(i+a.length);if(v!==sp&&!/kg|gk|pb|bp|td|dt|dhth|thdh|chs|sch/.test(v))out.add(v);i=sp.indexOf(a,i+1)}}
  return [...out];
}
function mk(right,cands){const seen=new Set([right]),ds=[];for(const c of cands){if(c==null||seen.has(c))continue;seen.add(c);ds.push(c);if(ds.length===3)break}const opts=shuffle([right,...ds]);return{opts,ans:opts.indexOf(right)}}
const vLab=i=>V_SP[i]===V_ISO[i]?V_SP[i]:`${V_SP[i]} · ${V_ISO[i]}`;
const idx=n=>[...Array(n).keys()];
const taIn=s=>`<span class="ta-in" lang="ta">${esc(s)}</span>`;
function qFor(key){
  const p=key.split(':'),k=p[0],flip=Math.random()<.5;let q;
  if(k==='v'){
    const v=p[1],i=V_IND[v],others=[VPART[i],...shuffle(idx(12))];
    q=flip?{prompt:`Which vowel sounds like <strong>${esc(vLab(i))}</strong>?`,lang:'ta',...mk(v,others.map(j=>VOWELS[j]))}
          :{prompt:'How does this vowel sound?',big:v,...mk(vLab(i),others.map(vLab))};
    q.explain=`${ta(v)} is ${esc(vLab(i))}, ${esc(VOWEL_HINT[i])}.`;
  }else if(k==='c'){
    const c=p[1],grp=(CONFUSE.find(g=>g.includes(c))||[]).filter(x=>x!==c),others=[...shuffle(grp),...shuffle(CONS18)],lab=x=>CONS_INFO[x][1];
    q=flip?{prompt:`Which letter is <strong>${esc(lab(c))}</strong>?`,lang:'ta',...mk(c,others)}
          :{prompt:'Which sound does this letter make?',big:c+'்',...mk(lab(c),others.map(lab))};
    q.explain=`${ta(c)} is ${esc(lab(c))}.`;
  }else if(k==='s'){
    const s=p[1],u=units(s)[0],c=u.c,vi=u.v,others=[VPART[vi],...shuffle(idx(12))],syl=j=>c+SIGN_LIST[j];
    q=flip?{prompt:`${ta(c+'்')} + ${ta(VOWELS[vi])} = ?`,lang:'ta',...mk(s,others.map(syl))}
          :{prompt:'How do you read this letter?',big:s,...mk(spokenWord(s),others.map(j=>spokenWord(syl(j))))};
    q.explain=`${ta(s)} = ${ta(c+'்')} + ${ta(VOWELS[vi])}, read ${esc(spokenWord(s))}.`;
  }else if(k==='w'){
    const t=p[1],g=BWORDS.find(x=>x[0]===t)[1],sp=spokenWord(t);
    q=flip?{prompt:`What does ${taIn(t)} mean?`,...mk(g,shuffle(BWORDS).map(x=>x[1]))}
          :{prompt:'How do you say this word?',big:t,...mk(sp,[...shuffle(readVariants(sp)),...shuffle(BWORDS).map(x=>spokenWord(x[0]))])};
    q.explain=`${ta(t)} is read ${esc(sp)} and means '${esc(g)}'.`;
  }else if(k==='pn'){
    const i=+p[1];
    q={prompt:`What does ${taIn(PRON[i][0])} mean?`,...mk(PRON[i][1],shuffle(PRON).map(x=>x[1]))};
    q.explain=`${ta(PRON[i][0])} means ${esc(PRON[i][1])}. Its verbs end in ${ta('-'+PRON[i][2])}.`;
  }else if(k==='pv'){
    const pi=+p[1],vi=+p[2],ti=+p[3],form=vform(pi,vi,ti),en=veng(pi,vi,ti);
    q=flip?{prompt:'What does this mean?',big:form,...mk(en,[...[0,1,2].filter(x=>x!==ti).map(x=>veng(pi,vi,x)),...shuffle(idx(PRON.length)).map(j=>veng(j,vi,ti))])}
          :{prompt:`${ta(PRON[pi][0])} ___ <span class="muted">(${esc(VEN[vi][0])}, ${TENSES[ti]})</span>`,lang:'ta',...mk(form,shuffle(idx(PRON.length)).map(j=>vform(j,vi,ti)))};
    q.explain=`${ta(PRON[pi][0]+' '+form)}: ${esc(en)}. The ending ${ta('-'+PRON[pi][2])} goes with ${ta(PRON[pi][0])}.`;
  }else if(k==='cs'){
    const [s,en,r,ds]=CSENT[+p[1]];
    q={prompt:`Fill the gap: “${esc(en)}”`,kural:esc(s).replace('___','<span class="blank" aria-label="gap"></span>'),lang:'ta',...mk(r,shuffle(ds))};
    q.explain=ta(s.replace('___',r));
  }else if(k==='ce'){
    const i=+p[1],[e,m,ex,exen]=CASES[i];
    q=flip?{prompt:`Which ending means <strong>${esc(m)}</strong>?`,lang:'ta',...mk(e,shuffle(CASES).map(x=>x[0]))}
          :{prompt:`What does the ending ${taIn(e)} mean?`,...mk(m,shuffle(CASES).map(x=>x[1]))};
    q.explain=`${ta(e)} means ${esc(m)}: ${ta(ex)}, '${esc(exen)}'.`;
  }else if(k==='j'){
    const [a,b,r,ds,ri]=JOINS[+p[1]];
    q=flip?{prompt:`${ta(a+' + '+b+' → '+r)}<br>Which rule is at work?`,...mk(RULES[ri],shuffle(RULES))}
          :{prompt:`Join these the way a kural would: ${ta(a+' + '+b)}`,lang:'ta',...mk(r,shuffle(ds))};
    q.explain=`${ta(a+' + '+b+' → '+r)}: ${esc(RULES[ri])}.`;
  }
  q.key=key;return q;
}
function minPairs(list){return `<div class="mp">${list.map(([a,ga,b,gb])=>`<div class="mp-row">${[[a,ga],[b,gb]].map(([w,g])=>`<div class="mp-cell"><span class="sw" lang="ta">${esc(w)}</span><span class="sg"><span class="tr">${esc(tr(w))}</span>${esc(g)}</span>${spkBtn(w)}</div>`).join('')}</div>`).join('')}</div>`}
function ruleCards(rules,speak){return `<div class="rules">${rules.map((r,i)=>`<div class="rule"><span class="rn">${i+1}</span><h3>${esc(r.h)}</h3>${r.p?`<p class="muted small">${r.p}</p>`:''}${r.ex.map(([w,g])=>`<div class="say-row"><span class="sw" lang="ta">${esc(w)}</span><span class="sg"><span class="tr">${esc(tr(w))}</span>${g?' '+esc(g):''}</span>${speak?spkBtn(w):''}</div>`).join('')}</div>`).join('')}</div>`}
function table(head,rows){return `<div class="tablewrap"><table class="tbl"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function trickCard(t){return `<div class="trick"><h3 lang="ta">${t.h}</h3><p>${esc(t.t)}</p>${t.ex.map(([w,g])=>`<div class="say-row"><span class="sw" lang="ta">${w}</span><span class="sg"><span class="tl" style="font-style:italic">${esc(spokenWord(w))}</span> · ${esc(g)}</span>${spkBtn(w)}</div>`).join('')}</div>`}
const sec=(eb,h,inner,first)=>`<section class="sec"${first?' style="margin-top:28px"':''}><p class="eyebrow">${eb}</p><h2>${h}</h2>${inner}</section>`;
const PV_KEYS=PRON.flatMap((_,pi)=>VERBS.flatMap((_,vi)=>[0,1,2].filter(ti=>vform(pi,vi,ti)).map(ti=>`pv:${pi}:${vi}:${ti}`)));
const POS=['built in','after','after','after','joined below','joined below','before','before','before','both sides','both sides','both sides'];

const BASICS=[
{id:'b1',n:1,ta:'உயிர் எழுத்து',title:'The twelve vowels',
 lede:`Tamil grammar calls vowels <span lang="ta">உயிர்</span>, “life”. There are twelve: five pairs of short and long, plus ai and au. Length changes meaning, so it is worth getting right first.`,
 body:()=>sec('Five pairs and two more','Short and long',
   `<div class="pairs">${[[0,1],[2,3],[4,5],[6,7],[9,10],[8,11]].map(pr=>`<div class="pair">${pr.map(i=>`<button type="button" class="pcell" data-say="${VOWELS[i]}"><span class="big" lang="ta">${VOWELS[i]}</span><span class="snd">${esc(vLab(i))}</span><span class="hint">${esc(VOWEL_HINT[i])}</span></button>`).join('')}</div>`).join('')}</div>
   <p class="muted small" style="margin-top:10px">In each pair the first is short (<span lang="ta">குறில்</span>) and the shaded one is long (<span lang="ta">நெடில்</span>). ஐ and ஔ both count as long.</p>`,true)
  +sec('Why it matters','Length changes the word',minPairs([["கல்","stone","கால்","leg"],["பல்","tooth","பால்","milk"],["எடு","take","ஏடு","a palm-leaf page"],["கொடு","give","கோடு","a line"]])),
 items:()=>VOWELS.map(v=>'v:'+v)},

{id:'b2',n:2,ta:'மெய் எழுத்து',title:'Eighteen consonants',
 lede:`Consonants are <span lang="ta">மெய்</span>, “body”. On its own a consonant wears a dot, the <span lang="ta">புள்ளி</span>: <span lang="ta">க்</span> is just k. Take the dot away and the letter carries a built-in a: <span lang="ta">க</span> is ka.`,
 body:()=>sec('Three families of six','Hard, soft, in between',
   `${MEI.map(([n,e,cs])=>`<div class="mei-row"><div class="rl"><b lang="ta">${n}</b><span class="muted">${e}</span></div><div class="tiles">${[...cs].map(c=>`<button type="button" class="tile" data-say="${c}"><span class="big" lang="ta">${c}்</span><span class="tl">${CONS_INFO[c][2]}</span></button>`).join('')}</div></div>`).join('')}
   <p class="gram-b" style="margin-top:10px">The hard six are stops. The soft six are nasals, and each sits under its hard partner: <span lang="ta">ங</span> with <span lang="ta">க</span>, <span lang="ta">ஞ</span> with <span lang="ta">ச</span>, <span lang="ta">ண</span> with <span lang="ta">ட</span>, <span lang="ta">ந</span> with <span lang="ta">த</span>, <span lang="ta">ம</span> with <span lang="ta">ப</span>, <span lang="ta">ன</span> with <span lang="ta">ற</span>. The middle six are neither.</p>`,true)
  +sec('Listen closely','Sounds English does not have',`<div class="rules">${[...TRICKY,TD_CARD].map(trickCard).join('')}</div>`)
  +sec('One letter, two sounds','Why க can be k or g',`<p class="gram-b">Tamil has no separate letters for g, d, b or j. <span lang="ta">க ச ட த ப</span> each cover a hard and a soft sound, and the position in the word decides which. <a href="#b4">Basics 4</a> gives the four rules.</p>`),
 items:()=>CONS18.map(c=>'c:'+c)},

{id:'b3',n:3,ta:'உயிர்மெய்',title:'Vowel signs',
 lede:`Join a consonant and a vowel and the vowel shrinks into a sign: <span lang="ta">க் + ஆ = கா</span>. Learn the eleven signs and you can read all 216 combinations.`,
 body:()=>sec('Eleven signs','Where each sign sits',
   table(['Vowel','Sign','With க','With ம','With ல','Where'],VOWELS.map((v,i)=>[`<span class="tt" lang="ta">${v}</span>`,SIGN_LIST[i]?`<span class="tt" lang="ta">◌${SIGN_LIST[i]}</span>`:'<span class="muted">none</span>',...['க','ம','ல'].map(c=>`<span class="tt d" lang="ta">${c+SIGN_LIST[i]}</span><span class="tr small d">${esc(tr(c+SIGN_LIST[i]))}</span>`),`<span class="muted">${POS[i]}</span>`])),true)
  +sec('Read in sound order','Signs that come first on the page',
   `<p class="gram-b">Three signs (<span lang="ta">ெ ே ை</span>) are written before the consonant, and three (<span lang="ta">ொ ோ ௌ</span>) wrap around it. You still say the consonant first: <span lang="ta">கெ</span> is ke, <span lang="ta">கொ</span> is ko.</p>
   <div class="tiles uyir">${[6,7,8,9,10,11].map(i=>`<button type="button" class="tile" data-say="க${SIGN_LIST[i]}"><span class="big" lang="ta">க${SIGN_LIST[i]}</span><span class="tl">${spokenWord('க'+SIGN_LIST[i])}</span><span class="eq" lang="ta">க் + ${VOWELS[i]}</span></button>`).join('')}</div>`)
  +sec('Learn by sight','The u and ū signs change shape',
   `<p class="gram-b">Most signs look the same on every consonant. The u and ū signs fuse with the letter and take a different shape on each one.</p>
   <div class="tablewrap"><table class="grid216"><tbody>${[4,5].map(i=>`<tr><td>${V_SP[i]}</td>${CONS18.map(c=>`<td lang="ta">${c+SIGN_LIST[i]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
   <p class="muted small" style="margin-top:10px">Every combination is on the <a href="#letters">Letters</a> page.</p>`),
 items:()=>[...'கசடதபமநலரவயளழறன'].flatMap(c=>SIGN_LIST.map(s=>'s:'+c+s))},

{id:'b4',n:4,ta:'சொற்களைப் படித்தல்',title:'Reading whole words',
 lede:`Tamil script uses one letter for k and g, one for t and d, one for p and b, and one for s and ch. Where the letter sits in a word decides the sound. Four rules cover nearly every word.`,
 body:()=>sec('Position decides the sound','The four rules',ruleCards([
   {h:'At the start of a word: hard',ex:[['கடல்','sea'],['தலை','head'],['பசி','hunger'],['சொல்','word']]},
   {h:'Doubled: hard',ex:[['அப்பா','father'],['பத்து','ten'],['பச்சை','green'],['வணக்கம்','hello']]},
   {h:'After a nasal: soft',ex:[['தங்கம்','gold'],['பந்து','ball'],['அம்பு','arrow'],['நண்பன்','friend']]},
   {h:'Between vowels: soft',ex:[['மகன்','son'],['காடு','forest'],['மாதம்','month'],['பகல்','daytime']]}],true),true)
  +sec('Two clusters to memorise','ற்ற reads tr, ன்ற reads ndr',ruleCards([
   {h:'ற்ற = tr',ex:[['கற்ற','learned'],['வெற்றி','victory'],['காற்று','wind']]},
   {h:'ன்ற = ndr',ex:[['நன்றி','thank you'],['என்று','that (quoting)'],['மூன்று','three']]}],true))
  +sec('Try it','Read these, then tap to check',`<div class="wgrid">${BWORDS.map(([t,g])=>`<button type="button" class="wcell" data-say="${t}" data-reveal><span class="big" lang="ta">${t}</span><span class="rd">${esc(spokenWord(t))}</span><span class="g">${esc(g)}</span></button>`).join('')}</div>`),
 items:()=>BWORDS.map(w=>'w:'+w[0])},

{id:'b5',n:5,ta:'வாக்கியம்',title:'Sentences, pronouns and verbs',
 lede:`A Tamil sentence ends with its verb, and the verb's ending tells you who is doing it. With those two ideas, simple sentences fall into place.`,
 body:()=>sec('Word order','The verb comes last',B5SENTS.map(([s,gl,en])=>`<div class="sent"><p class="st" lang="ta">${esc(s)}</p><p class="tr">${esc(tr(s))}</p><p class="gl">${esc(gl)} → <strong>${esc(en)}</strong></p>${spkBtn(s)}</div>`).join(''),true)
  +sec('Who is doing it','Pronouns and their endings',table(['Tamil','Means','Verb ending'],PRON.map(([t,m,e])=>[`${tw(t)}`,esc(m),`<span lang="ta" class="tt">-${e}</span>`]))
   +`<p class="note"><span lang="ta">நீங்கள்</span> is also how you speak to elders and anyone you'd address politely. <span lang="ta">நீ</span> is for friends, children and younger family.</p>`)
  +sec('One verb, three tenses','படி: to study, to read',table(['Pronoun','Past','Present','Future'],PRON.map((pr,pi)=>[`<span lang="ta" class="tt">${pr[0]}</span>`,...[0,1,2].map(ti=>{const f=vform(pi,0,ti)||VERBS[0][3];return `<span lang="ta" class="d">${f}</span><span class="tr small d">${esc(tr(f))}</span>`})]))
   +`<p class="note">Spot the tense in the middle of the word. Past usually has <span lang="ta">-த்த-</span>, <span lang="ta">-ந்த-</span> or <span lang="ta">-ன-</span>; present has <span lang="ta">-கிற-</span>; future has <span lang="ta">-ப்ப-</span> or <span lang="ta">-வ-</span>. In speech you'll hear <span lang="ta">படிச்சேன், படிக்கறேன், படிப்பேன்</span> and <span lang="ta">வந்தேன், வர்றேன், வருவேன்</span>.</p>`),
 items:()=>[...PRON.map((_,i)=>'pn:'+i),...PV_KEYS],
 drill:()=>[...shuffle(PRON.map((_,i)=>'pn:'+i)).slice(0,2),...shuffle(PV_KEYS).slice(0,6)]},

{id:'b6',n:6,ta:'வேற்றுமை உருபுகள்',title:'Case endings',
 lede:`Where English puts a small word before a noun (to, in, with, from), Tamil adds an ending after it. Eight endings carry most of the meaning in any sentence, and the kurals use older forms of the same ones.`,
 body:()=>sec('Eight endings','What each one does',table(['Ending','Means','Example','In the kurals'],CASES.map(([e,m,ex,en,k])=>[`<span lang="ta" class="tt">${e}</span>`,esc(m),`${tw(ex)}<span class="muted small d">${esc(en)}</span>`,k?`<span lang="ta">${esc(k)}</span>`:'<span class="muted">–</span>'])),true)
  +sec('The noun adjusts','Small changes before an ending',ruleCards([
   {h:'Nouns in -அம் take -அத்து-',ex:[['மரம் → மரத்தை, மரத்தில்','tree']]},
   {h:'டு and று double',ex:[['வீடு → வீட்டை, வீட்டுக்கு','house']]},
   {h:'A வ் joins a vowel ending',ex:[['அம்மா → அம்மாவை, அம்மாவுக்கு','mother']]},
   {h:'Pronouns change shape',ex:[['நான் → என்னை, எனக்கு','I'],['நீ → உன்னை, உனக்கு','you']]}])),
 items:()=>[...CSENT.map((_,i)=>'cs:'+i),...CASES.map((_,i)=>'ce:'+i)],
 drill:()=>[...shuffle(CSENT.map((_,i)=>'cs:'+i)).slice(0,5),...shuffle(CASES.map((_,i)=>'ce:'+i)).slice(0,3)]},

{id:'b7',n:7,ta:'புணர்ச்சி',title:'How words join',
 lede:`Printed kurals fuse words together, and so does natural speech. Four rules undo most of it. Once you can spot them, a dense line of verse splits back into ordinary words.`,
 body:()=>sec('Sandhi','The four joining rules',ruleCards([
   {h:'A final உ drops before a vowel',ex:[['எழுத்து + எல்லாம் → எழுத்தெல்லாம்',''],['காசு + இல்லை → காசில்லை',''],['நாடு + எங்கும் → நாடெங்கும்','']]},
   {h:'Two vowels meet: a glide slips in',p:'After இ, ஈ, ஐ, எ, ஏ the glide is ய்; after the others it is வ்.',ex:[['கனி + இருப்ப → கனியிருப்ப',''],['உள + ஆக → உளவாக',''],['பூ + ஐ → பூவை','']]},
   {h:'A hard consonant doubles',p:'After -ஐ, -க்கு, and the pointing அ, இ, எ.',ex:[['பாலை + குடி → பாலைக் குடி',''],['வீட்டுக்கு + போ → வீட்டுக்குப் போ',''],['அ + பொருள் → அப்பொருள்','']]},
   {h:'A final consonant changes',p:'ல் becomes ற், ள் becomes ட், and ம் becomes the nasal that matches the next letter.',ex:[['கல் + க → கற்க',''],['செல்வத்துள் + செல்வம் → செல்வத்துட் செல்வம்',''],['நன்னயம் + செய்து → நன்னயஞ் செய்து','']]}]),true)
  +`<p class="note">Modern writing is looser about rules 3 and 4. The kurals apply all four, every time, so these rules are your key to the <a href="#k1">first lesson</a>.</p>`,
 items:()=>JOINS.map((_,i)=>'j:'+i)}
];

