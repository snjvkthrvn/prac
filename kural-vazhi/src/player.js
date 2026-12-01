/* ───────────── lesson player ─────────────
   A session is a queue of exercises. Wrong answers come back at the end (up to twice);
   the progress bar only moves when an exercise is finished. */
let SES=null;
const PRAISE=[['அருமை!','Excellent!'],['சரி!','Correct!'],['நன்று!','Well done!'],['சபாஷ்!','Bravo!'],['சூப்பர்!','Super!']];
const tokEn=s=>String(s).replace(/[.,!?;:“”"()]/g,' ').split(/\s+/).filter(Boolean);
const tokTa=s=>String(s).replace(/[.,!?;:“”"()]/g,' ').split(/\s+/).filter(Boolean);
const normEn=s=>tokEn(String(s).toLowerCase().replace(/[’‘]/g,"'")).join(' ');
function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function optsFrom(right,cands,key){const seen=new Set([key(right)]),out=[right];for(const c of cands){if(c==null)continue;const k=key(c);if(seen.has(k))continue;seen.add(k);out.push(c);if(out.length===4)break}return shuffle(out)}
const fmtTime=s=>`${Math.floor(s/60)}:${pad2(s%60)}`;
const canListen=()=>!!speech&&!(prefs.noListenUntil>Date.now());

/* ---------- exercise builders: words ---------- */
function wordPool(w){
  const bad=new Set(w.alts.map(a=>a.toLowerCase()));
  const ok=x=>x.ta!==w.ta&&!x.alts.some(a=>bad.has(a.toLowerCase()));
  return [...shuffle(WORDS.filter(x=>x.unit===w.unit)),...shuffle(WORDS.filter(x=>state.words[x.sid])),...shuffle(WORDS)].filter(ok);
}
const wNote=w=>w.sp&&prefs.spk?`In speech: ${ta(w.sp)}`:'';
const W=w=>({key:'uw:'+w.id,sid:w.sid});
function exIntro(w){return{t:'intro',w,sid:w.sid}}
function exTaEn(w){const o=optsFrom(w,wordPool(w),x=>x.en);return{t:'pick',prompt:'What does this mean?',big:w.ta,audio:w.ta,opts:o.map(x=>({label:x.en})),ans:o.indexOf(w),explain:wNote(w),...W(w)}}
function exEnTa(w){const o=optsFrom(w,wordPool(w),x=>x.ta);return{t:'pick',prompt:`How do you say <strong>“${esc(w.en)}”</strong>?`,opts:o.map(x=>({label:x.ta,lang:'ta',sub:tr(x.ta)})),ans:o.indexOf(w),explain:wNote(w),...W(w)}}
function exPic(w){
  const c=wordPool(w).filter(x=>x.pic);if(!w.pic||c.length<3)return exEnTa(w);
  const o=optsFrom(w,c,x=>x.pic);
  return{t:'pick',layout:'pics',prompt:`Which one is <strong>“${esc(w.en)}”</strong>?`,opts:o.map(x=>({label:x.ta,lang:'ta',sub:tr(x.ta),pic:x.pic})),ans:o.indexOf(w),explain:wNote(w),...W(w)};
}
function exListenWord(w){const o=optsFrom(w,wordPool(w),x=>x.ta);return{t:'pick',prompt:'Tap what you hear',audioOnly:true,audio:w.ta,opts:o.map(x=>({label:x.ta,lang:'ta'})),ans:o.indexOf(w),explain:`${ta(w.ta)} means “${esc(w.en)}”.`,...W(w)}}
function exSpokenWord(w){
  if(!w.sp)return exTaEn(w);
  const o=optsFrom(w.sp,shuffle(WORDS.filter(x=>x.sp&&x.ta!==w.ta&&x.sp!==w.sp)).map(x=>x.sp),x=>x);
  return{t:'pick',prompt:'How do people usually <strong>say</strong> this?',big:w.ta,audio:w.sp,opts:o.map(x=>({label:x,lang:'ta',sub:tr(x)})),ans:o.indexOf(w.sp),explain:`${ta(w.ta)} is the written form; ${ta(w.sp)} is what you'll hear. It means “${esc(w.en)}”.`,...W(w)};
}
function exMatch(ws){
  const out=[],sT=new Set(),sE=new Set();
  for(const w of shuffle(ws)){if(sT.has(w.ta)||sE.has(w.en.toLowerCase()))continue;sT.add(w.ta);sE.add(w.en.toLowerCase());out.push(w);if(out.length===5)break}
  if(out.length<3)return null;
  return{t:'match',pairs:out.map(w=>[{label:w.ta,lang:'ta',say:w.ta},{label:w.en}]),sids:out.map(w=>w.sid)};
}
function wordEx(w,easy,hard){
  const u=UBY[w.unit];
  if(u&&u.spoken&&w.sp&&Math.random()<.6)return exSpokenWord(w);
  const kinds=easy?[w.pic?exPic:exTaEn,exTaEn]:hard?[exEnTa,exTypeTaWord,exTypeTaWord,exTaEn]:[exTaEn,exEnTa,exEnTa];
  if(!easy&&!hard&&w.pic)kinds.push(exPic);
  if(!easy&&canListen())kinds.push(exListenWord);
  return pick(kinds)(w);
}

/* ---------- exercise builders: sentences ---------- */
const sentPool=s=>[...shuffle(SENTS.filter(x=>x.unit===s.unit&&x!==s)),...shuffle(SENTS.filter(x=>x.unit!==s.unit))];
function extraTiles(ans,cands,n,lower){const have=new Set(ans.map(t=>lower?t.toLowerCase():t)),out=[];for(const t of cands){const k=lower?t.toLowerCase():t;if(have.has(k))continue;have.add(k);out.push(t);if(out.length>=n)break}return out}
const S=s=>({key:'us:'+s.id});
const sNote=s=>s.sp&&prefs.spk?`In speech: ${ta(s.sp)}`:'';
function exBuildEn(s){
  const ans=tokEn(s.en),n=ans.length<4?3:4;
  const tiles=shuffle([...ans,...extraTiles(ans,sentPool(s).flatMap(x=>shuffle(tokEn(x.en))),n,true)]);
  return{t:'build',prompt:'Translate this sentence',show:s.ta,showSp:s.sp,audio:s.ta,lang:'en',tiles,answers:s.alts.map(a=>tokEn(a).map(x=>x.toLowerCase())),answerText:s.en,...S(s)};
}
function exBuildTa(s,listen){
  const ans=tokTa(s.ta),nm=nearMisses(ans).slice(0,2),nr=Math.max(1,(ans.length<3?2:3)-nm.length);
  const tiles=shuffle([...ans,...nm,...extraTiles([...ans,...nm],sentPool(s).flatMap(x=>shuffle(tokTa(x.ta))),nr,false)]);
  return Object.assign({t:'build',prompt:'Write this in Tamil',showEn:s.en,lang:'ta',tiles,answers:taVariants(ans),accept:taAccept(s),spokenSet:s.sp?taVariants(tokTa(s.sp)).map(v=>v.join(' ')):[],answerText:s.ta,explain:sNote(s),...S(s)},
    listen?{prompt:'Tap what you hear',showEn:'',audioOnly:true,audio:s.ta,explain:`“${esc(s.en)}”`}:{});
}
function exBuildSpoken(s){
  if(!s.sp)return exBuildTa(s);
  const ans=tokTa(s.sp),written=tokTa(s.ta).filter(t=>!ans.includes(t));
  const tiles=shuffle([...ans,...extraTiles(ans,[...written,...sentPool(s).flatMap(x=>tokTa(x.sp||x.ta))],3,false)]);
  return{t:'build',prompt:'Say it the everyday way',showWritten:s.ta,showEn:s.en,lang:'ta',tiles,answers:[ans],answerText:s.sp,explain:`Written: ${ta(s.ta)}`,...S(s)};
}
function exFill(s){
  const toks=tokTa(s.ta);if(toks.length<2)return exBuildTa(s);
  const known=new Set(WORDS.map(w=>w.ta));let at=toks.findIndex(t=>known.has(t));if(at<0)at=Math.floor(Math.random()*toks.length);
  const right=toks[at],o=optsFrom(right,shuffle(SENTS.filter(x=>x!==s)).flatMap(x=>tokTa(x.ta)),x=>x);
  return{t:'pick',prompt:'Fill in the blank',kural:toks.map((t,i)=>i===at?'<span class="blank" aria-label="gap"></span>':esc(t)).join(' '),kuralEn:s.en,opts:o.map(x=>({label:x,lang:'ta',sub:tr(x)})),ans:o.indexOf(right),explain:`${ta(s.ta)} “${esc(s.en)}”`,...S(s)};
}
function exTypeEn(s){return{t:'type',prompt:'Type this in English',show:s.ta,showSp:s.sp,audio:s.ta,answers:s.alts,answerText:s.en,...S(s)}}
function sentEx(s,hard){
  const u=UBY[s.unit];
  if(u&&u.spoken&&s.sp&&Math.random()<.6)return exBuildSpoken(s);
  const kinds=hard?[exBuildTa,exBuildTa,exTypeTa,exTypeTa,exTypeEn,exFill]:[exBuildEn,exBuildTa,exBuildTa,exFill];
  if(canListen())kinds.push(x=>exBuildTa(x,true));
  if(s.sp&&prefs.spk&&hard)kinds.push(exBuildSpoken);
  return pick(kinds)(s);
}

/* ---------- English → Tamil: accepted answers, near-miss tiles, typing, hints ---------- */
// Tamil drops "I", "you" and "we" when the verb ending already says who, and a time word may lead the sentence.
const PRO_DROP=new Set(['நான்','நீ','நீங்கள்','நாங்கள்','நாம்']);
const TIME_W=new Set(['இன்று','நாளை','நேற்று','இப்போது','தினமும்','காலையில்','மாலையில்']);
const SUBJ_W=new Set(['நான்','நீ','நீங்கள்','நாங்கள்','நாம்','அவன்','அவள்','அவர்','அவர்கள்','அப்பா','அம்மா','தாத்தா','பாட்டி','அண்ணன்','என்னால்']);
const PERSON_END=/(ேன்|ோம்|ாய்|ீர்கள்|ீர்களா|ாயா|லாம்|லாமா)$/;
function taVariants(toks){
  const out=[toks],ti=toks.findIndex(t=>TIME_W.has(t));
  if(ti>0){const v=toks.slice();v.splice(ti,1);v.unshift(toks[ti]);out.push(v)}
  if(ti===0&&toks.length>2&&SUBJ_W.has(toks[1])){const v=toks.slice();[v[0],v[1]]=[v[1],v[0]];out.push(v)}
  out.slice().forEach(v=>{const pi=v.findIndex(t=>PRO_DROP.has(t));if(pi>=0&&v.length>2&&PERSON_END.test(v[v.length-1]))out.push(v.filter((_,j)=>j!==pi))});
  const seen=new Set();return out.filter(v=>{const k=v.join(' ');if(seen.has(k))return false;seen.add(k);return true});
}
function taAccept(s){const out=taVariants(tokTa(s.ta)).map(v=>v.join(' '));if(s.sp)taVariants(tokTa(s.sp)).forEach(v=>out.push(v.join(' ')));return [...new Set(out)]}
// near misses: the same word with the wrong person, or its opposite, so building the answer tests grammar
const SWAP={'இங்கே':'அங்கே','அங்கே':'இங்கே','எங்கே':'இங்கே','இந்த':'அந்த','அந்த':'இந்த','இந்தப்':'அந்தப்','இந்தச்':'அந்தச்','அந்தக்':'இந்தக்','வேண்டும்':'வேண்டாம்','வேண்டாம்':'வேண்டும்','வேண்டுமா':'வேண்டாமா',
  'இன்று':'நேற்று','நேற்று':'நாளை','நாளை':'இன்று','என்':'உங்கள்','உங்கள்':'என்','நான்':'நாங்கள்','நாங்கள்':'நான்','அவன்':'அவள்','அவள்':'அவன்','இவன்':'இவள்','இவள்':'இவன்','மேலே':'கீழே','கீழே':'மேலே',
  'வலது':'இடது','இடது':'வலது','பிடிக்கும்':'பிடிக்காது','பிடிக்காது':'பிடிக்கும்','தெரியும்':'தெரியாது','தெரியாது':'தெரியும்','முடியும்':'முடியாது','முடியாது':'முடியும்','இருக்கிறது':'இருக்கின்றன',
  'இருக்கின்றன':'இருக்கிறது','எனக்கு':'உங்களுக்கு','எனக்குக்':'உங்களுக்குக்','எனக்குப்':'உங்களுக்குப்','எனக்குத்':'உங்களுக்குத்'};
const PERS=['ார்கள்','ீர்கள்','ேன்','ோம்','ான்','ாள்','ார்','ாய்'];
const TENSE_BASE=/(கிற|ந்த|த்த|ட்ட|ின|ன|வ|ப்ப|ய்த|ற்ற)$/;
function nearMisses(toks){
  const out=[];
  toks.forEach(t=>{
    if(SWAP[t])out.push(SWAP[t]);
    const suf=PERS.find(x=>t.endsWith(x));
    if(suf){const base=t.slice(0,-suf.length);if(TENSE_BASE.test(base))shuffle(PERS.filter(x=>x!==suf)).slice(0,2).forEach(x=>out.push(base+x))}
    if(t.endsWith('கிறது'))out.push(t.slice(0,-5)+'கிறேன்');
  });
  return [...new Set(shuffle(out))].filter(x=>!toks.includes(x));
}
// typed Tamil is compared by sound, so Tamil script and Tanglish (naan, thanni, vanakkam) both work
const romanize=x=>trWith(spokenWord,String(x));
const SKEL=[[/zh/g,'l'],[/ndr/g,'nr'],[/ttr/g,'tr'],[/rr/g,'tr'],[/ng/g,'nk'],[/nj/g,'ns'],[/sh/g,'s'],[/ch/g,'s'],[/th/g,'t'],[/dh/g,'t'],[/ph/g,'p'],[/kh/g,'k'],[/gh/g,'k'],
  [/j/g,'s'],[/z/g,'l'],[/d/g,'t'],[/g/g,'k'],[/b/g,'p'],[/w/g,'v'],[/f/g,'p'],[/q/g,'k'],[/x/g,'ks'],[/c/g,'s'],[/h/g,''],[/aa/g,'a'],[/ee/g,'i'],[/ii/g,'i'],[/oo/g,'u'],[/uu/g,'u'],[/ae/g,'e'],[/oa/g,'o'],[/(.)\1+/g,'$1']];
function skel(x){x=String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z\s]/g,' ');for(const [a,b] of SKEL)x=x.replace(a,b);return x.replace(/\s+/g,' ').trim()}
function exTypeTa(s){return Object.assign(exBuildTa(s),{t:'typeta'})}
function exTypeTaWord(w){return{t:'typeta',prompt:`Write <strong>“${esc(w.en)}”</strong> in Tamil`,lang:'ta',accept:[w.ta,...(w.sp?[w.sp]:[])],spokenSet:w.sp?[w.sp]:[],answerText:w.ta,explain:wNote(w),...W(w)}}
// hints on the English side: what each word is in Tamil, or why it has no Tamil word
const EN_FN={the:'Tamil has no word for “the”.',a:'ஒரு, or nothing at all',an:'ஒரு, or nothing at all',is:'Often no word at all. “Is (somewhere)” is இருக்கிறது.',am:'Often no word at all. “Am (somewhere)” is இருக்கிறேன்.',
  are:'Often no word at all. “Are (somewhere)” is இருக்கிறார்கள்.',"i'm":'நான் (there is no word for “am”)',"it's":'அது (there is no word for “is”)',"that's":'அது (no word for “is”)',"what's":'என்ன',
  "let's":'the -ஓம் ending: சாப்பிடுவோம் “let’s eat”',"don't":'a negative verb (-ஆதே, -ஆது) or வேண்டாம்',"can't":'முடியாது',"didn't":'-அவில்லை on the verb: வரவில்லை',to:'-க்கு (to a place or a person)',
  in:'-இல் (in, at)',at:'-இல் (at a place) · -க்கு (at a time)',on:'மேலே (on top of) · -இல்',of:'-இன், -உடைய',with:'-ஓடு, -உடன் (together with) · -ஆல் (using)',from:'-இலிருந்து',
  not:'இல்லை, or a negative verb ending',please:'the polite -ங்கள் ending, or தயவுசெய்து',will:'the future ending on the verb',do:'no separate word',does:'no separate word',did:'the past ending on the verb',
  very:'மிகவும் (spoken ரொம்ப)',and:'-உம் on each word, or மற்றும்',but:'ஆனால்',so:'அதனால்',because:'ஏனென்றால்',if:'-ஆல் on the verb: வந்தால் “if (someone) comes”',than:'-ஐ விட',
  have:'எனக்கு … இருக்கிறது, “to me there is”',has:'… இருக்கிறது, “there is”',can:'முடியும் (able) · தெரியும் (know how)',must:'வேண்டும்',may:'-லாம் on the verb',want:'வேண்டும் (with எனக்கு)',
  i:'நான்',me:'என்னை, எனக்கு',my:'என்',you:'நீங்கள் (polite) · நீ (familiar)',your:'உங்கள் · உன்',he:'அவன் · அவர் (respectful)',him:'அவனை, அவனுக்கு',his:'அவனுடைய',she:'அவள் · அவர் (respectful)',
  her:'அவளுடைய, அவளுக்கு',it:'அது',we:'நாங்கள் · நாம் (including you)',us:'எங்களை, எங்களுக்கு',our:'எங்கள் · நம்',they:'அவர்கள்',them:'அவர்களை, அவர்களுக்கு',their:'அவர்களுடைய',
  this:'இது · இந்த (before a noun)',that:'அது · அந்த (before a noun)',these:'இவை',here:'இங்கே',there:'அங்கே',what:'என்ன',where:'எங்கே',who:'யார்',when:'எப்போது',why:'ஏன்',how:'எப்படி',which:'எது'};
const EN_IDX={};
WORDS.forEach(w=>w.alts.forEach(a=>{const k=a.toLowerCase().replace(/\(.*?\)/g,'').trim();if(k&&!/\s/.test(k))(EN_IDX[k]=EN_IDX[k]||[]).push(w)}));
function enLookup(word){
  const k=word.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z']/g,'');
  if(EN_FN[k])return{fn:EN_FN[k]};
  for(const t of [k,k.replace(/'s$/,''),k.replace(/ies$/,'y'),k.replace(/es$/,''),k.replace(/s$/,''),k.replace(/ing$/,''),k.replace(/ing$/,'e'),k.replace(/ed$/,''),k.replace(/ed$/,'e'),k.replace(/d$/,'')])
    if(EN_IDX[t])return{ws:[...new Map(EN_IDX[t].map(w=>[w.ta,w])).values()].slice(0,3)};
  return null;
}
const enTokens=x=>String(x).split(' ').map(t=>{const core=t.replace(/[.,!?;:“”"]/g,''),tail=t.slice(core.length);return core&&t.startsWith(core)?`<button type="button" class="hw" data-pl="hint" data-en="1" data-w="${esc(core)}">${esc(core)}</button>${esc(tail)}`:esc(t)}).join(' ');

/* ---------- exercise builders: script and kurals ---------- */
// wrap the older multiple-choice questions (script drills, kural questions) as player exercises
function exFromQ(q,noTr){
  return{t:'pick',prompt:q.prompt,big:q.big,kural:q.kural,quote:q.quote,noTr:!!noTr,audio:q.big&&/[஀-௿]/.test(q.big)?q.big:null,
    opts:q.opts.map(o=>({label:o,lang:q.lang,sub:q.lang==='ta'&&!noTr?tr(o):''})),ans:q.ans,explain:q.explain,key:q.key,sid:q.sid};
}
const exScript=k=>exFromQ(qFor(k),true);
function exListenLetter(chars){
  const right=pick(chars),o=optsFrom(right,shuffle(chars),x=>x);
  return{t:'pick',prompt:'Tap what you hear',audioOnly:true,audio:right,noTr:true,opts:o.map(x=>({label:x,lang:'ta'})),ans:o.indexOf(right),explain:`That was ${ta(right)}, read ${esc(spokenWord(right))}.`};
}
function exScriptMatch(kind){
  let pairs;
  if(kind==='sv')pairs=shuffle(idx(12)).slice(0,5).map(i=>[{label:VOWELS[i],lang:'ta',say:VOWELS[i]},{label:vLab(i)}]);
  else if(kind==='sc')pairs=shuffle(CONS18).slice(0,5).map(c=>[{label:c+'்',lang:'ta',say:c},{label:CONS_INFO[c][2]}]);
  else if(kind==='ss'){const c=pick([...'கசதபமநலரவ']);pairs=shuffle(idx(12)).slice(0,5).map(i=>[{label:c+SIGN_LIST[i],lang:'ta',say:c+SIGN_LIST[i]},{label:spokenWord(c+SIGN_LIST[i])}])}
  else pairs=shuffle(BWORDS).slice(0,5).map(([t,g])=>[{label:t,lang:'ta',say:t},{label:g}]);
  return{t:'match',pairs};
}
function kuralExercises(L){
  const cards=shuffle(CARD_WORDS.filter(w=>w.Ls.includes(L))).slice(0,4),ex=[];
  cards.forEach(c=>{const w=inLesson(c,L);ex.push(exFromQ(Object.assign(qMeaning(w,L),{key:'kw:'+c.id,sid:c.id})))});
  ex.push(exFromQ(qComplete(L)));
  L.lines.forEach((line,li)=>{
    const ans=line.map(clean),others=extraTiles(ans,shuffle(LESSONS.filter(x=>x!==L)).flatMap(x=>x.cirs.map(clean)),2,false);
    ex.push({t:'build',prompt:`Put line ${li+1} back in order`,showEn:li===0?L.en:'',lang:'ta',tiles:shuffle([...ans,...others]),answers:[ans],answerText:ans.join(' '),explain:`Kural ${L.n}, line ${li+1}.`});
  });
  ex.push(exFromQ(qWhich(L)));
  return ex;
}

/* ---------- session lifecycle ---------- */
function startSession(o){
  const ex=(o.ex||[]).filter(Boolean);
  if(!ex.length)return;
  SES=Object.assign({kind:'lesson',xp:10,queue:ex.map(e=>Object.assign({},e)),i:0,total:ex.length,doneN:0,ok:0,bad:0,start:Date.now(),seen:{},missed:[],hearts:null,phase:'ask'},o);
  openPlayer();showEx();
}
function openPlayer(){
  let el=$('#player');
  if(!el){el=document.createElement('div');el.id='player';el.className='player';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Lesson');document.body.appendChild(el);el.addEventListener('click',onPlayerClick);el.addEventListener('input',onPlayerInput)}
  el.hidden=false;document.body.classList.add('in-player');
}
function closePlayer(){
  SES=null;const el=$('#player');if(el){el.hidden=true;el.innerHTML=''}
  document.body.classList.remove('in-player');
  render(false);refreshTop();
  if(view==='learn')scrollToCurrent();
}
function showEx(){
  Object.assign(SES,{phase:'ask',sel:null,built:[],typed:'',result:null,confirm:false});
  const e=SES.queue[SES.i];
  if(e.t==='match'){const n=e.pairs.length;SES.m={L:shuffle(idx(n)),R:shuffle(idx(n)),sl:null,sr:null,done:new Set(),flash:null,missed:false}}
  if(e.t==='build'&&e.lang==='ta'&&e.accept&&prefs.taInput==='type')e.t='typeta';
  else if(e.t==='typeta'&&e.tiles&&prefs.taInput==='tiles')e.t='build';
  renderPlayer();
  if(e.t==='intro'){if(prefs.auto)say(e.w.ta)}
  else if(e.t==='kintro'){if(prefs.auto)say(kText(e.K))}
  else if(e.audio&&(e.audioOnly||prefs.auto))say(e.audio);
  const f=$('#player .pl-body');if(f)f.scrollTop=0;
}
function canCheck(e){
  if(e.t==='pick')return SES.sel!=null;
  if(e.t==='build')return SES.built.length>0;
  if(e.t==='type')return !!normEn(SES.typed||'');
  if(e.t==='typeta')return !!(SES.typed||'').trim();
  return false;
}
function check(){
  const e=SES.queue[SES.i];if(SES.phase!=='ask'||!canCheck(e))return;
  let ok=false,almost=false,given='',more={};
  if(e.t==='pick'){ok=SES.sel===e.ans;given=e.opts[SES.sel].label}
  else if(e.t==='build'){
    const toks=SES.built.map(i=>e.tiles[i]),norm=e.lang==='en'?toks.map(t=>t.toLowerCase()):toks;
    ok=e.answers.some(a=>a.length===norm.length&&a.every((t,j)=>t===norm[j]));given=toks.join(' ');
  }else if(e.t==='type'){
    const v=normEn(SES.typed),targets=e.answers.map(normEn);ok=targets.includes(v);given=SES.typed;
    if(!ok){const best=Math.min(...targets.map(t=>lev(t,v)));if(best<=Math.max(1,Math.floor(v.length/14))){ok=true;almost=true}}
  }else if(e.t==='typeta'){
    const raw=SES.typed.trim(),isTa=/[\u0B80-\u0BFF]/.test(raw),nT=x=>String(x).normalize('NFC').replace(/[.,!?;:“”"]/g,' ').replace(/\s+/g,' ').trim();
    given=raw;let hit=isTa?e.accept.find(a=>nT(a)===nT(raw)):null;
    if(hit)ok=true;
    else{
      const sk=skel(romanize(raw));let bd=1e9;
      for(const a of e.accept){const d=lev(skel(romanize(a)),sk);if(d<bd){bd=d;hit=a}}
      if(bd===0){ok=true;almost=isTa}else if(bd<=Math.max(1,Math.floor(sk.length/12))){ok=true;almost=true}
    }
    more={hit:ok?hit:null,latin:!isTa};
  }
  SES.result=Object.assign({ok,almost,given},more);SES.phase='fb';
  ok?SFX.ok():SFX.bad();
  record(e,ok);
  renderPlayer();
}
function record(e,ok){
  const first=!e.retry;
  if(first){if(ok){SES.ok++;SES.combo=(SES.combo||0)+1}else{SES.bad++;SES.combo=0;SES.missed.push(e)}if(e.key)noteMiss(e.key,ok);if(e.sid)SES.seen[e.sid]=(SES.seen[e.sid]!==false)&&ok;
    if(e.kn){SES.kseen=SES.kseen||{};SES.kseen[e.kn]=(SES.kseen[e.kn]!==false)&&ok}
    if(SES.placement&&e.stage!=null){const g=SES.stages[e.stage]||(SES.stages[e.stage]={seen:0,bad:0});g.seen++;if(!ok)g.bad++}}
  if(ok){SES.doneN++;return}
  if(SES.hearts!=null){SES.hearts--;SES.doneN++;return}
  if((e.tries||0)<2)SES.queue.push(Object.assign({},e,{retry:true,tries:(e.tries||0)+1}));else SES.doneN++;
}
function advance(){
  const e=SES.queue[SES.i];
  if(explCtl){explCtl.abort();explCtl=null}SES.expl=null;
  if(e&&(e.t==='intro'||e.t==='kintro'||e.t==='tip'||e.t==='match'))SES.doneN++;
  if(e&&e.t==='match'){if(e.sids)e.sids.forEach(id=>{if(SES.seen[id]===undefined)SES.seen[id]=!SES.m.missed});SES.m.missed?SES.bad++:SES.ok++}
  if(SES.hearts!=null&&SES.hearts<=0){if(SES.placement)return finish();SES.phase='fail';renderPlayer();return}
  SES.i++;
  if(SES.i>=SES.queue.length)return finish();
  showEx();
}
function skipListening(){
  prefs.noListenUntil=Date.now()+15*60e3;savePrefs();
  const keep=SES.queue.filter((x,j)=>j<SES.i||!x.audioOnly),removed=SES.queue.length-keep.length;
  SES.queue=keep;SES.total=Math.max(SES.doneN,SES.total-removed);
  if(SES.i>=SES.queue.length)return finish();
  showEx();
}
function finish(){
  const R=SES,secs=Math.round((Date.now()-R.start)/1000),graded=R.ok+R.bad,acc=graded?Math.round(100*R.ok/graded):100;
  const perfect=R.bad===0&&graded>0,passed=R.placement||R.hearts==null||R.hearts>0;
  for(const id in R.seen)seeWord(id,R.seen[id]);
  if(R.kseen&&R.kind!=='chapter')for(const n in R.kseen)if(krHeart(+n))krSee(+n,R.kseen[n]);
  let xp=passed?(R.xp||10)+(perfect&&R.kind!=='practice'?5:0):0;
  if(passed&&R.onDone)R.onDone(R,{acc,perfect});
  const before=xpToday();
  addXP(xp);
  const goalHit=before<prefs.goal&&before+xp>=prefs.goal;
  R.res={xp,acc,secs,perfect,goalHit,ach:checkAch({perfect})};R.phase='end';
  persist();SFX.done();renderPlayer();
  const b=$('#player [data-pl="close"]');if(b)b.focus();
}

/* ---------- rendering ---------- */
const hintTokens=s=>String(s).split(' ').map(t=>{const core=t.replace(/[.,!?;:“”"]/g,''),tail=t.slice(core.length);return core&&t.startsWith(core)?`<button type="button" class="hw" data-pl="hint" data-w="${esc(core)}">${esc(core)}</button>${esc(tail)}`:esc(t)}).join(' ');
function showHint(b){
  const box=b.closest('.pl-in');if(!box)return;
  box.querySelectorAll('.hint-pop').forEach(x=>x.remove());
  const w=b.dataset.w,g=HINT_OF[w],pop=document.createElement('div'),en=!!b.dataset.en,L=en?enLookup(w):null;
  pop.className='hint-pop';pop.setAttribute('role','status');
  pop.innerHTML=en?`<span class="hp-w">${esc(w)}</span>${!L?'<span class="hp-en">No hint for this word yet.</span>':L.fn?`<span class="hp-en">${taWrap(L.fn)}</span>`:L.ws.map(x=>`<span class="hp-row"><span class="hp-ta" lang="ta">${esc(x.ta)}</span>${prefs.tr==='off'?'':` <span class="hp-tr">${esc(tr(x.ta))}</span>`}</span>`).join('')}`
    :`<span class="hp-ta" lang="ta">${esc(w)}</span>${prefs.tr==='off'?'':`<span class="hp-tr">${esc(tr(w))}</span>`}<span class="hp-en">${g?esc(g):'No hint for this word yet.'}</span>`;
  box.appendChild(pop);
  const r=b.getBoundingClientRect(),br=box.getBoundingClientRect();
  pop.style.left=Math.max(0,Math.min(r.left-br.left,br.width-pop.offsetWidth))+'px';pop.style.top=(r.bottom-br.top+6)+'px';
  if(!en)say(w);else if(L&&L.ws)say(L.ws[0].ta);
}
function mdHTML(text){return esc(text).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').split(/\n{2,}/).map(b=>{const L=b.split('\n');return L.every(l=>/^\s*([-*•]|\d+\.)\s+/.test(l))?'<ul>'+L.map(l=>'<li>'+l.replace(/^\s*([-*•]|\d+\.)\s+/,'')+'</li>').join('')+'</ul>':'<p>'+L.join('<br>')+'</p>'}).join('')}
const trLine=(s,cls)=>prefs.tr==='off'?'':`<p class="tr ${cls||'ex-tr'}">${esc(tr(s))}</p>`;
function srcHTML(e){
  let h='';
  if(e.audioOnly)h+=`<div class="ex-audio"><button type="button" class="aud big" data-say="${esc(e.audio)}" aria-label="Play again">${ICON.spk}</button><button type="button" class="aud slow" data-say="${esc(e.audio)}" data-slow="1">Slower</button></div>`;
  else if(e.big)h+=`<div class="ex-big">${e.audio?`<button type="button" class="aud" data-say="${esc(e.audio)}" aria-label="Hear it">${ICON.spk}</button>`:''}<span class="ex-big-ta" lang="ta">${esc(e.big)}</span></div>${e.noTr?'':trLine(e.big,'ex-tr center')}`;
  if(e.show)h+=`<div class="bubble"><button type="button" class="aud" data-say="${esc(e.audio||e.show)}" aria-label="Hear it">${ICON.spk}</button><div class="b-in"><p class="b-ta" lang="ta">${hintTokens(e.show)}</p>${trLine(e.show,'b-tr')}${e.showSp&&prefs.spk?`<p class="b-sp"><span class="label">Spoken</span>${ta(e.showSp)}</p>`:''}</div></div>`;
  if(e.showWritten)h+=`<div class="bubble"><button type="button" class="aud" data-say="${esc(e.showWritten)}" aria-label="Hear it">${ICON.spk}</button><div class="b-in"><p class="b-lab">Written</p><p class="b-ta" lang="ta">${hintTokens(e.showWritten)}</p>${trLine(e.showWritten,'b-tr')}</div></div>`;
  if(e.showEn)h+=`<div class="bubble en"><div class="b-in"><p class="b-en">${enTokens(e.showEn)}</p></div></div>`;
  if(e.kural)h+=`<p class="q-kural" lang="ta">${e.kural}</p>${e.kuralEn?`<p class="muted small center">“${esc(e.kuralEn)}”</p>`:''}`;
  if(e.quote)h+=`<p class="ex-quote">“${esc(e.quote)}”</p>`;
  return h;
}
function optsHTML(e){
  const fb=SES.phase==='fb',short=e.opts.every(o=>!o.sub&&!o.pic&&String(o.label).length<16);
  const cls=e.layout==='pics'?'ex-opts pics':short?'ex-opts grid':'ex-opts';
  return `<div class="${cls}" role="radiogroup" aria-label="Choices">${e.opts.map((o,i)=>{
    let st='';if(fb){if(i===e.ans)st=' right';else if(i===SES.sel)st=' wrong'}else if(SES.sel===i)st=' sel';
    return `<button type="button" class="ex-opt${st}" data-pl="opt" data-i="${i}" role="radio" aria-checked="${SES.sel===i}"${fb?' disabled':''}><span class="k" aria-hidden="true">${i+1}</span>${o.pic?`<span class="pic" aria-hidden="true">${esc(o.pic)}</span>`:''}<span class="ot"><span class="ol"${o.lang?` lang="${o.lang}"`:''}>${esc(o.label)}</span>${o.sub&&prefs.tr!=='off'?`<span class="os">${esc(o.sub)}</span>`:''}</span></button>`}).join('')}</div>`;
}
function tileHTML(e,ti,kind,pos,ghost){
  const t=e.tiles[ti],isTa=e.lang==='ta';
  return `<button type="button" class="tile${ghost?' ghost':''}" ${ghost?'disabled tabindex="-1" aria-hidden="true"':`data-pl="${kind}" data-i="${pos}"`}${isTa?' lang="ta"':''}${SES.phase==='fb'&&!ghost?' disabled':''}><span>${esc(t)}</span>${isTa&&prefs.tr!=='off'?`<small>${esc(tr(t))}</small>`:''}</button>`;
}
function buildHTML(e){
  const used=new Set(SES.built);
  return `<div class="ans-line${SES.phase==='fb'?(SES.result.ok?' is-ok':' is-bad'):''}" aria-label="Your answer">${SES.built.map((ti,j)=>tileHTML(e,ti,'slot',j)).join('')||'<span class="ans-ph">Tap the tiles below to build your answer</span>'}</div>
  <div class="bank">${e.tiles.map((t,i)=>tileHTML(e,i,'tile',i,used.has(i))).join('')}</div>`;
}
function matchHTML(e){
  const M=SES.m,col=(order,side)=>order.map(pi=>{
    const it=e.pairs[pi][side],done=M.done.has(pi),sel=side===0?M.sl===pi:M.sr===pi,flash=M.flash&&M.flash[side]===pi;
    return `<button type="button" class="mt${done?' done':''}${sel?' sel':''}${flash?' flash':''}" data-pl="m" data-side="${side}" data-i="${pi}"${done?' disabled':''}${it.lang?` lang="${it.lang}"`:''}><span>${esc(it.label)}</span>${it.lang==='ta'&&prefs.tr!=='off'?`<small>${esc(tr(it.label))}</small>`:''}</button>`}).join('');
  return `<div class="match"><div class="mcol">${col(M.L,0)}</div><div class="mcol">${col(M.R,1)}</div></div>`;
}
function introHTML(e){
  const w=e.w;
  return `<p class="ex-tag">New word</p><div class="intro">${w.pic?`<span class="intro-pic" aria-hidden="true">${esc(w.pic)}</span>`:''}
    <button type="button" class="intro-ta" data-say="${esc(w.ta)}" lang="ta">${esc(w.ta)} <span class="aud-i">${ICON.spk}</span></button>
    ${trLine(w.ta,'intro-tr')}<p class="intro-en">${esc(w.alts.join(', '))}</p>
    ${w.sp&&prefs.spk?`<p class="intro-sp"><span class="label">Spoken</span><button type="button" class="linkbtn" data-say="${esc(w.sp)}" lang="ta">${esc(w.sp)}</button></p>`:''}</div>`;
}
function tipHTML(e){
  const p=e.p;
  return `<p class="ex-tag">Tip · ${esc(e.unit)}</p><div class="tip-card"><h2 class="ex-h">${taWrap(p.h)}</h2><p>${taWrap(p.b)}</p><div class="ex">${p.ex.map(([a,b])=>`<div class="ex-row"><span class="ex-ta"><button type="button" class="linkbtn tip-say" data-say="${esc(a.replace(/[·→]/g,','))}" lang="ta">${esc(a)}</button>${prefs.tr==='off'?'':`<span class="tr">${esc(tr(a))}</span>`}</span><span class="ex-en">${esc(b)}</span></div>`).join('')}</div></div>`;
}
function bodyHTML(e){
  if(e.t==='intro')return introHTML(e);
  if(e.t==='kintro')return kintroHTML(e);
  if(e.t==='tip')return tipHTML(e);
  let h=`<h2 class="ex-h">${e.t==='match'?'Match the pairs':e.prompt}</h2>`;
  if(e.t==='match')return h+matchHTML(e);
  h+=srcHTML(e);
  if(e.t==='pick')h+=optsHTML(e);
  else if(e.t==='build')h+=buildHTML(e)+(e.lang==='ta'&&e.accept&&SES.phase==='ask'?'<p class="type-help"><button type="button" class="linkbtn" data-pl="typeit">Type it instead</button></p>':'');
  else if(e.t==='typeta')h+=`<label class="sr" for="plType">Your answer in Tamil</label><textarea id="plType" class="ex-type ta-type" rows="2" placeholder="Type in Tamil, or in English letters" autocomplete="off" autocapitalize="off" spellcheck="false"${SES.phase==='fb'?' disabled':''}>${esc(SES.typed||'')}</textarea><p class="type-help">Tamil script or English letters both work: <em>naan</em> for <span lang="ta">நான்</span>, <em>thanni</em> for <span lang="ta">தண்ணி</span>.${e.tiles&&SES.phase==='ask'?' <button type="button" class="linkbtn" data-pl="tiles">Use word tiles</button>':''}</p>`;
  else if(e.t==='type')h+=`<label class="sr" for="plType">Your answer</label><textarea id="plType" class="ex-type" rows="3" placeholder="Type in English" autocomplete="off" autocapitalize="off" spellcheck="false"${SES.phase==='fb'?' disabled':''}>${esc(SES.typed||'')}</textarea>`;
  return h;
}
function answerHTML(e){
  if(e.t==='pick'){const o=e.opts[e.ans];return `<span${o.lang?` lang="${o.lang}"`:''}>${esc(o.label)}</span>${o.sub&&prefs.tr!=='off'?` <span class="tr">${esc(o.sub)}</span>`:''}`}
  if(e.lang==='ta')return `${ta(e.answerText)}${prefs.tr!=='off'?` <span class="tr">${esc(tr(e.answerText))}</span>`:''}`;
  return esc(e.answerText);
}
function footHTML(e){
  const wrap=(cls,msg,btns)=>`<div class="pl-foot ${cls}"><div class="pl-foot-in"><div class="pl-fb" aria-live="polite">${msg}</div><div class="pl-acts">${btns}</div></div></div>`;
  if(e.t==='intro'||e.t==='kintro'||e.t==='tip')return wrap('','',`<button type="button" class="btn primary big" data-pl="continue">Continue</button>`);
  if(e.t==='match'){const all=SES.m.done.size===e.pairs.length;return wrap(all?'is-ok':'',all?`<div class="fb-h">${PRAISE[0][0]} <span>All matched</span></div>`:'',`<button type="button" class="btn big ${all?'ok':'primary'}" data-pl="continue"${all?'':' disabled'}>Continue</button>`)}
  if(SES.phase==='fb'){
    const r=SES.result;
    if(r.ok){
      const p=pick(PRAISE);let extra='';
      if(e.t==='typeta'){
        const h=r.hit||e.answerText,spk=(e.spokenSet||[]).includes(h);
        if(r.almost)extra+=`<p>Close. The exact spelling is ${ta(h)}</p>`;
        else if(r.latin)extra+=`<p>In Tamil script: ${ta(h)}${prefs.tr!=='off'?` <span class="tr">${esc(tr(h))}</span>`:''}</p>`;
        if(spk)extra+=`<p class="fb-x">That's the spoken form. Written Tamil: ${ta(e.answerText)}</p>`;
        else if(tokTa(h).join(' ')!==tokTa(e.answerText).join(' '))extra+=`<p class="fb-x">Also right: ${ta(e.answerText)}</p>`;
      }
      else if(r.almost)extra+=`<p>Watch the spelling: ${esc(e.answerText)}</p>`;
      else if(e.t==='build'&&e.lang==='en'&&normEn(r.given)!==normEn(e.answerText))extra+=`<p>Also correct: ${esc(e.answerText)}</p>`;
      else if(e.t==='build'&&e.lang==='ta'&&e.accept&&r.given!==tokTa(e.answerText).join(' '))extra+=`<p class="fb-x">Also right: ${ta(e.answerText)}</p>`;
      if(e.explain&&!(e.t==='typeta'&&(e.spokenSet||[]).includes(r.hit)))extra+=`<p class="fb-x">${e.explain}</p>`;
      if(SES.combo>=5&&SES.combo%5===0)extra+=`<p class="fb-combo">${SES.combo} in a row!</p>`;
      return wrap('is-ok',`<div class="fb-h">${ICON.check} ${p[0]} <span>${p[1]}</span></div>${extra}`,`<button type="button" class="btn big ok" data-pl="continue">Continue</button>`);
    }
    const ex=sample&&!SES.expl&&['pick','build','type','typeta'].includes(e.t)?`<button type="button" class="btn ghost" data-pl="explain">Explain</button>`:'';
    return wrap('is-bad',`<div class="fb-h">Correct answer:</div><p class="fb-ans">${answerHTML(e)}</p>${e.explain?`<p class="fb-x">${e.explain}</p>`:''}`,`${ex}<button type="button" class="btn big bad" data-pl="continue">Got it</button>`);
  }
  const listen=e.audioOnly?`<button type="button" class="btn ghost" data-pl="skip">Can't listen now</button>`:'';
  return wrap('','',`${listen}<button type="button" class="btn primary big" data-pl="check"${canCheck(e)?'':' disabled'}>Check</button>`);
}
function kolamSVG(){
  let p='',d='';
  for(let i=0;i<8;i++)p+=`<path class="kp" style="--d:${(i*.07).toFixed(2)}s" transform="rotate(${i*45} 60 60)" d="M60 58C50 46 51 30 60 19c9 11 10 27 0 39z"/>`;
  for(let i=0;i<8;i++){const a=(i*45+22.5)*Math.PI/180;d+=`<circle cx="${(60+44*Math.cos(a)).toFixed(1)}" cy="${(60+44*Math.sin(a)).toFixed(1)}" r="2.8"/>`}
  return `<svg class="kolam" viewBox="0 0 120 120" aria-hidden="true"><g class="kps">${p}</g><circle class="kc" cx="60" cy="60" r="6"/><g class="kd">${d}</g></svg>`;
}
function endHTML(){
  const r=SES.res,goal=prefs.goal,today=xpToday(),pct=Math.min(100,Math.round(100*today/goal)),st=streak();
  return `<div class="pl-end">
    ${kolamSVG()}
    <h2 class="end-h">${esc(SES.endTitle||'Lesson complete!')}</h2>
    <p class="end-ta" lang="ta">${esc(SES.endTa||'பாடம் முடிந்தது')}</p>
    <div class="end-stats">
      <div class="es es-xp"><span class="es-h">XP earned</span><span class="es-v">${ICON.bolt}+${r.xp}</span></div>
      <div class="es es-acc"><span class="es-h">${r.perfect?'Flawless':'Accuracy'}</span><span class="es-v">${ICON.target}${r.acc}%</span></div>
      <div class="es es-time"><span class="es-h">Time</span><span class="es-v tnum">${fmtTime(r.secs)}</span></div>
    </div>
    <div class="end-goal"><div class="eg-row"><span>${r.goalHit?'Daily goal reached!':'Daily goal'}</span><span class="tnum">${today} / ${goal} XP</span></div><div class="eg-bar"><i style="width:${pct}%"></i></div>
    <p class="eg-streak">${ICON.flame}<span><strong>${st}</strong> day${st===1?'':'s'} in a row</span></p></div>
    ${r.ach.length?`<div class="end-ach"><p class="eyebrow">Achievement unlocked</p>${r.ach.map(a=>`<div class="ach-row">${achBadge(a,true)}<div><strong>${esc(a.en)}</strong> <span lang="ta">${esc(a.ta)}</span><p class="muted small">${esc(a.d)}</p></div></div>`).join('')}</div>`:''}
  </div>`;
}
function failHTML(){
  return `<div class="pl-end"><div class="fail-hearts">${ICON.heart}</div><h2 class="end-h">Out of hearts</h2><p class="muted center">This unit isn't ready to skip yet. Work through its lessons, or try the test again.</p></div>`;
}
function topHTML(){
  const pct=Math.round(100*SES.doneN/Math.max(1,SES.total));
  return `<div class="pl-top"><div class="pl-top-in"><button type="button" class="pl-x" data-pl="quit" aria-label="Quit">${ICON.x}</button>
  <div class="pl-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
  ${(SES.combo||0)>=3?`<span class="pl-combo" title="Correct answers in a row">${ICON.flame}<b class="tnum">${SES.combo}</b></span>`:''}
  ${SES.hearts!=null?`<span class="pl-hearts" aria-label="${SES.hearts} hearts left">${ICON.heart}<b>${SES.hearts}</b></span>`:''}</div></div>`;
}
function renderPlayer(){
  const el=$('#player');if(!el||!SES)return;
  if(SES.kind==='story')return renderStory();
  if(SES.phase==='end'||SES.phase==='fail'){
    el.innerHTML=`<div class="pl-body"><div class="pl-in">${SES.phase==='end'?endHTML():failHTML()}</div></div>
    <div class="pl-foot"><div class="pl-foot-in"><div class="pl-fb"></div><div class="pl-acts">${SES.phase==='fail'?`<button type="button" class="btn ghost" data-pl="close">Back to the path</button><button type="button" class="btn primary big" data-pl="retry">Try again</button>`:`<button type="button" class="btn primary big" data-pl="close">Continue</button>`}</div></div></div>`;
    return;
  }
  const e=SES.queue[SES.i];
  el.innerHTML=`${topHTML()}<div class="pl-body"><div class="pl-in${e.retry?' is-retry':''}">${e.retry?'<p class="ex-tag redo">Previous mistake</p>':''}${bodyHTML(e)}${SES.expl?explHTML():''}</div></div>${footHTML(e)}${SES.confirm?confirmHTML():''}`;
}
const confirmHTML=()=>`<div class="pl-modal" role="alertdialog" aria-modal="true" aria-labelledby="qtH"><div class="pl-modal-in"><h2 id="qtH">Leave this lesson?</h2><p class="muted">You'll lose the progress you've made in it.</p><div class="pl-acts col"><button type="button" class="btn primary big" data-pl="keep">Keep learning</button><button type="button" class="btn ghost" data-pl="leave">Leave</button></div></div></div>`;

/* ---------- interaction ---------- */
function tapMatch(side,pi){
  const M=SES.m,e=SES.queue[SES.i];
  if(M.done.has(pi))return;
  if(side===0){M.sl=pi;const it=e.pairs[pi][0];if(it.say&&speech==='browser')say(it.say)}else M.sr=pi;
  M.flash=null;
  if(M.sl!=null&&M.sr!=null){
    if(M.sl===M.sr){M.done.add(M.sl);SFX.tap();if(M.done.size===e.pairs.length)SFX.ok()}
    else{M.flash=[M.sl,M.sr];M.missed=true;SFX.bad();setTimeout(()=>{if(SES&&SES.m===M){M.flash=null;renderPlayer()}},450)}
    M.sl=M.sr=null;
  }
  renderPlayer();
}
function onPlayerClick(ev){
  if(!SES)return;
  const t=ev.target,sayB=t.closest('[data-say]');
  if(!t.closest('.hw'))$$('#player .hint-pop').forEach(x=>x.remove());
  if(sayB){say(sayB.dataset.say,!!sayB.dataset.slow);if(!sayB.dataset.pl)return}
  const b=t.closest('[data-pl]');if(!b||b.disabled)return;
  const a=b.dataset.pl,i=+b.dataset.i;
  if(SES.kind==='story')return storyClick(a,b);
  if(a==='quit'){if(SES.phase==='end')return closePlayer();SES.confirm=true;renderPlayer();$('#player [data-pl="keep"]').focus();return}
  if(a==='keep'){SES.confirm=false;renderPlayer();return}
  if(a==='leave'||a==='close')return closePlayer();
  if(a==='retry'){const o=SES.retryCfg;closePlayer();if(o)o();return}
  if(a==='hint')return showHint(b);
  if((a==='typeit'||a==='tiles')&&SES.phase==='ask'){const e=SES.queue[SES.i];e.t=a==='typeit'?'typeta':'build';prefs.taInput=a==='typeit'?'type':'tiles';savePrefs();SES.built=[];SES.typed='';renderPlayer();const x=$('#plType');if(x)x.focus();return}
  if(a==='explain')return explain();
  if(SES.phase==='fb'&&a!=='continue')return;
  if(a==='opt'){SES.sel=i;SFX.tap();const e=SES.queue[SES.i];const o=e.opts[i];if(o.lang==='ta'&&!e.audioOnly&&prefs.auto&&speech==='browser')say(o.label);renderPlayer();return}
  if(a==='tile'){SES.built.push(i);const e=SES.queue[SES.i];if(e.lang==='ta'&&prefs.auto&&speech==='browser')say(e.tiles[i]);SFX.tap();renderPlayer();return}
  if(a==='slot'){SES.built.splice(i,1);renderPlayer();return}
  if(a==='m')return tapMatch(+b.dataset.side,i);
  if(a==='check')return check();
  if(a==='skip')return skipListening();
  if(a==='continue')return advance();
}
function onPlayerInput(ev){
  if(ev.target.id!=='plType'||!SES)return;
  SES.typed=ev.target.value;
  const btn=$('#player [data-pl="check"]');if(btn)btn.disabled=!canCheck(SES.queue[SES.i]);
}
document.addEventListener('keydown',ev=>{
  if(!SES||$('#player').hidden)return;
  const inText=ev.target.closest&&ev.target.closest('textarea,input');
  if(ev.key==='Escape'){ev.preventDefault();if(SES.confirm){SES.confirm=false;renderPlayer()}else if(SES.phase!=='end'){SES.confirm=true;renderPlayer()}return}
  if(SES.confirm)return;
  if(SES.kind==='story')return storyKey(ev);
  const e=SES.queue[SES.i];
  if(ev.key==='Enter'&&!ev.shiftKey){
    if(SES.phase==='end'||SES.phase==='fail'){ev.preventDefault();return closePlayer()}
    ev.preventDefault();
    if(SES.phase==='fb'||e.t==='intro'||e.t==='kintro'||e.t==='tip'||(e.t==='match'&&SES.m.done.size===e.pairs.length))return advance();
    return check();
  }
  if(inText||SES.phase!=='ask'||!e)return;
  if(/^[1-9]$/.test(ev.key)){
    const n=+ev.key-1;
    if(e.t==='pick'&&n<e.opts.length){SES.sel=n;SFX.tap();renderPlayer()}
    else if(e.t==='build'){const free=e.tiles.map((_,j)=>j).filter(j=>!SES.built.includes(j));if(n<free.length){SES.built.push(free[n]);renderPlayer()}}
  }else if(ev.key==='Backspace'&&e.t==='build'&&SES.built.length){SES.built.pop();renderPlayer()}
});

/* ---------- stories ---------- */
function startStory(st){
  SES={kind:'story',st,items:st.lines,li:0,shownEn:{},q:null,start:Date.now(),ok:0,bad:0,qwrong:false,phase:'read',xp:10};
  openPlayer();renderStory();storySpeak();
}
function storySpeak(){const it=SES.items[SES.li];if(it&&Array.isArray(it)&&prefs.auto)say(it[1])}
function lineHTML(st,it,j){
  const [sp,t,en,spoken]=it,who=st.cast[sp]||['',''];
  return `<div class="sl${j===SES.li?' cur':''}"><div class="sl-who"><span lang="ta">${esc(who[0])}</span><small>${esc(who[1])}</small></div>
    <div class="sl-bub"><button type="button" class="aud" data-say="${esc(t)}" aria-label="Hear this line">${ICON.spk}</button><button type="button" class="sl-txt" data-pl="en" data-i="${j}" aria-expanded="${!!SES.shownEn[j]}"><span class="b-ta" lang="ta">${esc(t)}</span>${prefs.tr==='off'?'':`<span class="tr b-tr">${esc(tr(t))}</span>`}${SES.shownEn[j]?`<span class="sl-en">${esc(en)}</span>${spoken&&prefs.spk?`<span class="b-sp"><span class="label">Spoken</span>${ta(spoken)}</span>`:''}`:''}</button></div></div>`;
}
function renderStory(){
  const el=$('#player'),st=SES.st;
  if(SES.phase==='end'){
    el.innerHTML=`<div class="pl-body"><div class="pl-in">${endHTML()}</div></div><div class="pl-foot"><div class="pl-foot-in"><div class="pl-fb"></div><div class="pl-acts"><button type="button" class="btn primary big" data-pl="close">Continue</button></div></div></div>`;return;
  }
  const total=SES.items.length,pct=Math.round(100*SES.li/total),it=SES.items[SES.li];
  let body=`<div class="st-head"><p class="eyebrow">Story</p><h2 class="ex-h"><span lang="ta">${esc(st.ta)}</span> · ${esc(st.title)}</h2><p class="muted small">Tap a line to see what it means.</p></div><div class="st-lines">`;
  for(let j=0;j<=SES.li&&j<total;j++){const x=SES.items[j];if(Array.isArray(x))body+=lineHTML(st,x,j)}
  body+='</div>';
  let foot='';
  if(it&&!Array.isArray(it)){
    const q=it,ans=SES.qans;
    body+=`<div class="st-q"><p class="ex-h small">${esc(q.q)}</p><div class="ex-opts">${q.o.map((o,i)=>`<button type="button" class="ex-opt${ans!=null?(i===q.a?' right':i===SES.qpick?' wrong':''):''}" data-pl="qa" data-i="${i}"${ans!=null?' disabled':''}><span class="k">${i+1}</span><span class="ol">${esc(o)}</span></button>`).join('')}</div></div>`;
    foot=ans!=null?`<div class="pl-foot is-ok"><div class="pl-foot-in"><div class="pl-fb"><div class="fb-h">${ICON.check} ${pick(PRAISE)[0]} <span>That's right</span></div></div><div class="pl-acts"><button type="button" class="btn big ok" data-pl="next">Continue</button></div></div></div>`
      :`<div class="pl-foot${SES.qwrong?' is-bad':''}"><div class="pl-foot-in"><div class="pl-fb">${SES.qwrong?'<div class="fb-h">Not quite. Try again.</div>':''}</div><div class="pl-acts"></div></div></div>`;
  }else foot=`<div class="pl-foot"><div class="pl-foot-in"><div class="pl-fb"></div><div class="pl-acts"><button type="button" class="btn primary big" data-pl="next">${SES.li>=total-1?'Finish':'Continue'}</button></div></div></div>`;
  el.innerHTML=`<div class="pl-top"><div class="pl-top-in"><button type="button" class="pl-x" data-pl="quit" aria-label="Close story">${ICON.x}</button><div class="pl-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div></div>
  <div class="pl-body" id="stBody"><div class="pl-in">${body}</div></div>${foot}${SES.confirm?confirmHTML():''}`;
  const b=$('#stBody');if(b)b.scrollTop=b.scrollHeight;
}
function storyNext(){
  SES.li++;SES.qans=null;SES.qpick=null;SES.qwrong=false;
  if(SES.li>=SES.items.length){
    const st=SES.st,graded=SES.ok+SES.bad;
    const first=!nodeDone('st-'+st.id);markNode('st-'+st.id,true);
    const xp=first?15:5,before=xpToday();addXP(xp);
    SES.res={xp,acc:graded?Math.round(100*SES.ok/graded):100,secs:Math.round((Date.now()-SES.start)/1000),perfect:SES.bad===0,goalHit:before<prefs.goal&&before+xp>=prefs.goal,ach:checkAch({})};
    SES.phase='end';SES.endTitle='Story complete!';SES.endTa='கதை முடிந்தது';persist();SFX.done();renderStory();return;
  }
  renderStory();storySpeak();
}
function storyClick(a,b){
  if(a==='quit'){if(SES.phase==='end')return closePlayer();SES.confirm=true;renderStory();return}
  if(a==='keep'){SES.confirm=false;renderStory();return}
  if(a==='leave'||a==='close')return closePlayer();
  if(a==='en'){const j=+b.dataset.i;SES.shownEn[j]=!SES.shownEn[j];renderStory();return}
  if(a==='next')return storyNext();
  if(a==='qa'){
    const q=SES.items[SES.li],i=+b.dataset.i;
    if(i===q.a){SES.qans=i;SES.qpick=i;if(!SES.qwrong)SES.ok++;SFX.ok()}else{if(!SES.qwrong)SES.bad++;SES.qwrong=true;SES.qpick=i;SFX.bad()}
    renderStory();
  }
}
function storyKey(ev){
  const it=SES.items[SES.li];
  if(ev.key==='Enter'){ev.preventDefault();if(SES.phase==='end')return closePlayer();if(Array.isArray(it)||SES.qans!=null)return storyNext()}
  else if(/^[1-3]$/.test(ev.key)&&it&&!Array.isArray(it)&&SES.qans==null){const b=$(`#player [data-pl="qa"][data-i="${+ev.key-1}"]`);if(b)storyClick('qa',b)}
}

/* ---------- ask Claude to explain an answer ---------- */
let explCtl=null;
function explainPrompt(e,r){
  const strip=x=>String(x||'').replace(/<[^>]+>/g,'').trim(),correct=e.t==='pick'?e.opts[e.ans].label:e.answerText;
  const ctx=[e.show&&'Tamil sentence shown: '+e.show,e.showWritten&&'Written Tamil shown: '+e.showWritten,e.showEn&&'English shown: '+e.showEn,e.big&&'Shown: '+e.big,
    e.kural&&'Sentence with a gap: '+strip(e.kural),e.kuralEn&&'Meaning: '+e.kuralEn,e.quote&&'Quote: '+e.quote,e.audioOnly&&'The learner heard: '+e.audio].filter(Boolean).join('\n');
  return `You are a patient Tamil tutor helping a heritage speaker relearn Tamil. Explain one exercise from their lesson.

Exercise: ${strip(e.prompt)}
${ctx}
Correct answer: ${correct}
Learner's answer: ${r.given}

The learner was wrong. In under 120 words, explain why the correct answer is right and what was off about theirs. Write every Tamil word in Tamil script followed by a romanized reading in parentheses. Use plain English and short paragraphs, no headings.`;
}
const explHTML=()=>{const x=SES.expl;return `<div class="expl" id="explBox" aria-live="polite"><p class="eyebrow">Why?</p><div class="expl-t">${x.err?`<p>${esc(x.err)}</p>`:x.text?mdHTML(x.text):'<p class="muted">Thinking…</p>'}</div></div>`};
async function explain(){
  const e=SES.queue[SES.i],r=SES.result;if(!sample||!r)return;
  if(explCtl)explCtl.abort();
  const ctl=new AbortController(),S0=SES;explCtl=ctl;
  SES.expl={text:''};renderPlayer();
  const paint=t=>{if(SES!==S0||!SES.expl)return;SES.expl.text=t;const b=$('#explBox .expl-t');if(b)b.innerHTML=mdHTML(t)};
  try{const res=await sample(explainPrompt(e,r),{signal:ctl.signal,onText:({text})=>paint(text)});paint(res.text)}
  catch(err){
    if(SES!==S0||!SES.expl)return;const c=err&&err.code;
    if(c==='cancelled')return;
    if(['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'].includes(c)){sample=null;document.body.classList.remove('has-ask');SES.expl=null;renderPlayer();return}
    SES.expl={err:c==='rate_limited'?'Too many questions for now. Try again in a little while.':'The explanation did not come through. Try again later.'};renderPlayer();
  }finally{if(explCtl===ctl)explCtl=null}
}
