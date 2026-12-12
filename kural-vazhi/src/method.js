/* ───────────── the method: assimilation, stages, strands, planner, audits ─────────────
   Every kural passes through the Vedantic cycle the method builds on:
   Shravana (hear it attentively) → Manana (test it: guess, reconstruct, check) → Nididhyasana (live with it: spaced recall).
   A kural is "assimilated" once it has survived five spaced recalls, the last a fortnight after the one before. */
const IVL=[0,1,2,4,8,16,32,64,128];
const PHASE=['New','Heard','Tested','Internalising','Assimilated'];
const kOf=n=>state.kr[n]||{};
const kp=n=>kOf(n).p||0;
const kAssim=n=>kp(n)>=3&&(kOf(n).b||0)>=5;
const kStage=n=>kAssim(n)?4:kp(n);
function kSet(n,o){state.kr[n]=Object.assign({},kOf(n),o,{t:Date.now()})}
function kHeard(n){if(kp(n)<1)kSet(n,{p:1})}
// a recall of a kural: right every time → its next review moves further out; a slip → back soon.
// Lifecycle: Heard (p1) --initial study--> Tested (p2, first spaced recall tomorrow)
//   --spaced recalls--> Internalising (p3); assimilated after five spaced recalls (b>=5),
//   the gaps between recalls running 1, 2, 4, 8, 16 days.
function kReview(n,ok){
  const o=kOf(n),now=Date.now();let b=o.b||0;
  if(ok&&(o.p||0)<2){kSet(n,{p:2,b:0,d:now+DAY});return}
  // Re-reading a known kural is welcome practice, but it isn't a spaced recall.
  if(ok&&o.d>now)return;
  if(ok){b=Math.min(8,b+1);kSet(n,{p:3,b,d:now+IVL[Math.min(8,b+1)]*DAY,r:(o.r||0)+1})}
  else kSet(n,{p:o.p||0,b:Math.max(0,b-2),d:now+10*60e3});
}
function kDue(){const now=Date.now(),out=[];for(const k in state.kr){const o=state.kr[k];if(o&&((o.p>=2)||(o.p===1&&o.d))&&(o.d||0)<=now)out.push(+k)}return out.sort((a,b)=>(state.kr[a].d||0)-(state.kr[b].d||0))}
function kCount(){const c=[0,0,0,0,0];for(const k in state.kr){const s=kStage(+k);if(s)c[s]++}return c}
const kKnown=()=>Object.keys(state.kr).map(Number).filter(n=>kp(n)>=3);

/* ───────────── your word deck: words you chose and glossed yourself ───────────── */
const wdLive=()=>Object.keys(state.wd).filter(id=>state.wd[id]&&!state.wd[id].x);
const wdDue=()=>{const now=Date.now();return wdLive().filter(id=>state.wd[id].g&&(state.wd[id].d||0)<=now)};
const wdTodo=()=>wdLive().filter(id=>!state.wd[id].g);
function wdAdd(ta,g,n,extra){
  const id='w:'+ta,o=state.wd[id],live=o&&!o.x;
  state.wd[id]=Object.assign(live?o:{ta,b:0,d:Date.now()+20*60e3},{ta,n:(live&&o.n)||n||0,t:Date.now()},g!=null?{g:String(g).trim()}:{},extra||{});
  if(!live)delete state.wd[id].x;
  return id;
}
function wdReview(id,ok){const o=state.wd[id];if(!o)return;const now=Date.now();let b=o.b||0;if(ok){b=Math.min(8,b+1);Object.assign(o,{b,d:now+IVL[b]*DAY})}else Object.assign(o,{b:Math.max(0,b-2),d:now+10*60e3});o.t=now}
function wdRemove(id){const o=state.wd[id];if(o){o.x=1;o.t=Date.now();persist()}}

/* pronunciation: one spaced box per target sound, fed by self-ratings in the lab */
function soundReview(id,ok){const now=Date.now();const o=state.snd[id]||(state.snd[id]={b:0,d:now});let b=o.b||0;
  if(ok&&o.d>now)return;
  if(ok){b=Math.min(8,b+1);Object.assign(o,{b,d:now+IVL[b]*DAY})}else Object.assign(o,{b:Math.max(0,b-2),d:now+10*60e3});o.t=now;persist()}
const soundDue=()=>Object.keys(state.snd||{}).filter(id=>(state.snd[id].d||0)<=Date.now());
function nextDueAt(includeSounds=false){
  const now=Date.now();let next=Infinity;
  const consider=o=>{if(o?.d>now&&o.d<next)next=o.d};
  for(const o of Object.values(state.kr))if(o?.p>=1)consider(o);
  for(const o of Object.values(state.wd))if(o?.g&&!o.x)consider(o);
  if(includeSounds)Object.values(state.snd).forEach(consider);
  return next;
}
function accAdd(tag){const o=state.acc[tag]||(state.acc[tag]={n:0});o.n++;o.t=Date.now();persist()}

/* ───────────── the commonest building blocks of the Kural ─────────────
   The Kural has 6,332 different feet in 9,316, and most of them occur once, so learning feet by frequency
   gains little. What recurs is its grammar: a few dozen endings and little words carry most kurals.
   Each pattern lists its commonest forms (counted exactly in the text) and examples with the kural they come from. */
const PATTERNS=[
 {id:'opt',l:1,form:'-க',name:'Let one …',gist:'advice: “one should …”',
  body:'Put -க (sometimes -உக) on a verb and it becomes advice to everyone: கல் “learn” becomes கற்க “let one learn; learn!”. Most of the Kural\'s counsel is given this way.',
  ex:[['கற்க',391,'let one learn'],['நிற்க',391,'let one stand by it'],['துணிக',467,'let one commit'],['சொல்லுக',197,'let one speak']],forms:['கற்க','நிற்க','துணிக','சொல்லுக','கொள்க','செய்க','நாடுக','தேறுக']},
 {id:'nopt',l:1,form:'-அற்க',name:'Let one not …',gist:'a warning: “one should not …”',
  body:'The same advice turned negative: செய் “do” becomes செய்யற்க “let one not do; do not”.',
  ex:[['செய்யற்க',205,'let one not do']],forms:['செய்யற்க','சொல்லற்க','கொள்ளற்க','மறவற்க']},
 {id:'vn',l:1,form:'-அல் · -தல்',name:'The doing of …',gist:'a verb made a noun: “doing, punishing”',
  body:'-அல் or -தல் turns a verb into a noun: செய் becomes செயல் “doing, an action”; ஒறு becomes ஒறுத்தல் “punishing”. Ending a kural, it states the rule: … நன்னயஞ் செய்து விடல் “(the way is) to do them good and let it go”.',
  ex:[['ஒறுத்தல்',314,'punishing'],['விடல்',314,'letting go'],['பொறுத்தல்',151,'bearing with'],['செயல்',33,'doing, an action']],forms:['செயல்','கொளல்','விடல்','ஒறுத்தல்','பொறுத்தல்','கூறல்','உணல்']},
 {id:'cond',l:2,form:'-இன்',name:'If …',gist:'a condition: “if …”',
  body:'On a verb, -இன் means “if”: பெறு “get” becomes பெறின் “if one gets”; செய் becomes செயின் “if one does”. எனின் is “if it be so, if it is said”.',
  ex:[['பெறின்',54,'if one gets'],['செயின்',116,'if one does'],['எனின்',2,'if (it be so)'],['காணின்',488,'if one sees']],forms:['பெறின்','செயின்','காணின்','எனின்','யாதெனின்','உலகெனின்','உணரின்']},
 {id:'conc',l:2,form:'-இனும்',name:'Even if …',gist:'a concession: “even if, though”',
  body:'-இன் with -உம் “even” gives “even if”: கேள் “hear” becomes கேட்பினும் “even if one hears”; ஆயினும் is “even if it is”.',
  ex:[['கேட்பினும்',423,'even if one hears'],['ஆயினும்',144,'even if it is'],['செயினும்',104,'even if one does']],forms:['கேட்பினும்','ஆயினும்','செயினும்','தெனினும்','எனினும்','பெறினும்']},
 {id:'cause',l:2,form:'-ஆல் · -ஆன்',name:'By, because of',gist:'means or cause: “by, because of”',
  body:'-ஆல், and in the Kural often -ஆன், marks the means or the cause: தெய்வத்தான் “by fate”; பயத்தலான் “because they yield”; வேற்றுமையான் “because of the difference”.',
  ex:[['தெய்வத்தான்',619,'by fate'],['பயத்தலான்',202,'because they yield'],['தரலான்',131,'because it gives']],forms:['தெய்வத்தான்','பயத்தலான்','அதனான்','அதனால்','தரலான்']},
 {id:'fut',l:3,form:'-உம் on a verb',name:'Will, does',gist:'what happens: “will …, does …”',
  body:'On a verb, -உம் says what happens, always or in time: தா “give” becomes தரும் “gives, will give”; கெடு becomes கெடும் “comes to ruin”. These are among the commonest feet in the whole Kural.',
  ex:[['தரும்',619,'will give'],['தாங்கும்',151,'bears, holds up'],['கெடும்',109,'comes to ruin'],['விடும்',28,'leaves, gives up']],forms:['தரும்','கெடும்','விடும்','வரும்','செய்யும்','நிற்கும்','பயக்கும்','நகும்','தாங்கும்','அஞ்சும்']},
 {id:'pass',l:3,form:'படும்',name:'Is done',gist:'the passive: “is to be …”',
  body:'A verb in its -அ form with படும் makes the passive, often with the force of “must be”: அஞ்ச “to fear” + படும் gives அஞ்சப் படும் “is to be feared”. The metre usually puts படும் in a foot of its own, which makes it the single commonest foot in the Kural.',
  ex:[['படும்',202,'is (to be): அஞ்சப் படும், is to be feared']],forms:['படும்']},
 {id:'must',l:3,form:'வேண்டும் · வேண்டா',name:'Must, need not',gist:'need: “must”, “need not”',
  body:'வேண்டும் “is needed, must”; its negative வேண்டா “is not needed, need not”.',
  ex:[['வேண்டும்',21,'is needed, must'],['வேண்டா',37,'is not needed']],forms:['வேண்டும்','வேண்டா','வேண்டுப']},
 {id:'neg',l:4,form:'-ஆ · -ஆத',name:'Not, un-',gist:'a negative: “not, un-”',
  body:'An -ஆ- in a verb makes it negative: இன் “sweet” gives இன்னாத “unpleasant, harsh”; கேள் gives கேளா “not hearing”; கல் gives கல்லா “unlearned”. அமையாது is “will not hold together”.',
  ex:[['இன்னாத',100,'unpleasant, harsh'],['கேளா',66,'who have not heard'],['கல்லா',393,'unlearned'],['அமையாது',20,'cannot hold together']],forms:['இன்னாத','இன்னா','இன்னாது','கேளா','கல்லா','அமையாது','அல்லவை']},
 {id:'negn',l:4,form:'-ஆமை',name:'Not doing',gist:'a restraint: “not doing …”',
  body:'-ஆமை names a restraint as a noun: கொல் “kill” gives கொல்லாமை “not killing”; செய் gives செய்யாமை “not doing”. Many chapter titles take this shape, such as அழுக்காறாமை “not envying” and வெகுளாமை “not raging”.',
  ex:[['கொல்லாமை',321,'not killing'],['செய்யாமை',157,'not doing']],forms:['கொல்லாமை','செய்யாமை','வெகுளாமை']},
 {id:'lack',l:4,form:'இல் · இல்லை · இன்மை',name:'There is no …',gist:'absence: “there is no, without”',
  body:'இல் “there is not”, இல்லை “there is no …”, இன்மை “absence, want”. With -ஆர் it means “those without”: அன்பிலார் “those without love”.',
  ex:[['அன்பிலார்',72,'those without love'],['இல்லை',32,'there is no …'],['இன்மை',89,'lack, want']],forms:['இல்','இல்லை','இன்மை','அன்பிலார்','இலர்','இல்லார்']},
 {id:'they',l:5,form:'-அர் · -ஆர்',name:'Those who …',gist:'people: “those who …”',
  body:'-அர் or -ஆர் after a verb or noun means “those who …” (and is the respectful plural): அன்புடையார் “those who have love”; துறந்தார் “those who renounced”; சான்றோர் “the wise”. The metre often cuts the ending into its own foot, so கேளா தவர் is கேளாதவர் “those who have not heard”.',
  ex:[['அன்புடையார்',72,'those who have love'],['துறந்தார்',22,'those who renounced'],['சான்றோர்',197,'the wise, the noble']],forms:['பவர்','தவர்','யவர்','வார்','தார்','பவர்க்கு','துறந்தார்','சான்றோர்','மாந்தர்','அன்புடையார்']},
 {id:'he',l:5,form:'-அன் · -ஆன்',name:'He who …',gist:'one man: “he who …”',
  body:'-அன் or -ஆன் is the masculine singular: இழந்தவன் “a man who has lost”; சான்றோன் “a man of learning”; மன்னவன் “the king”; ஒருவன் “one person”.',
  ex:[['இழந்தவன்',788,'a man who has lost'],['சான்றோன்',69,'a man of learning and character'],['மன்னவன்',388,'the king']],forms:['மன்னவன்','வேந்தன்','ஒருவன்','என்பான்','இழந்தவன்','சான்றோன்']},
 {id:'ness',l:5,form:'-மை',name:'-ness',gist:'a quality as a noun: “-ness”',
  body:'-மை makes a quality into a noun: பெரு “great” gives பெருமை “greatness”; உடை “have” gives உடைமை “possessing”; கேள் “kin” gives கேண்மை “friendship”.',
  ex:[['பெருமை',21,'greatness'],['உடைமை',74,'possessing, having'],['கேண்மை',106,'friendship']],forms:['பெருமை','உடைமை','கேண்மை','பேதைமை','தூய்மை','சிறுமை','நன்மை','வாய்மை']},
 {id:'um',l:6,form:'-உம் on a noun',name:'And, also, even, all',gist:'inclusion: “and, even, every”',
  body:'On a noun, -உம் means “and”, “also” or “even”; on a question word it means “every”: என்பு “bone” gives என்பும் “even their bones”; யார்க்கும் “for anyone”; எஞ்ஞான்றும் “at all times”. எல்லாம் “all” is எல்லா with -உம்.',
  ex:[['என்பும்',72,'even their bones'],['யார்க்கும்',317,'for anyone'],['எஞ்ஞான்றும்',44,'at all times'],['எல்லாம்',72,'all, everything']],forms:['எஞ்ஞான்றும்','யார்க்கும்','கண்ணும்','என்பும்','எல்லாம்','உயிர்க்கும்','என்றும்']},
 {id:'emph',l:6,form:'-ஏ',name:'That very …',gist:'emphasis: “that very, indeed”',
  body:'-ஏ points hard at a word: அன்று “that day” becomes அன்றே “that very day”; ஆங்கு “there” becomes ஆங்கே “right there, at once”. The first kural ends on முதற்றே “has (God) as its very first”.',
  ex:[['அன்றே',108,'that very day'],['ஆங்கே',788,'right there, at once'],['முதற்றே',1,'has … as its very first']],forms:['ஆங்கே','நன்றே','கண்ணே','நெஞ்சே','அன்றே','முதற்றே','தானே']},
 {id:'like',l:6,form:'அற்று · போல',name:'Is like …',gist:'a likeness: “is like …”',
  body:'The Kural teaches by comparison. அற்று “it is like that” closes a simile: … காய்கவர்ந் தற்று “… is like plucking the unripe fruit”, where the metre cuts அற்று into the foot தற்று; போல means “like, as”.',
  ex:[['தற்று',100,'is like (அற்று, cut by the metre)'],['கைபோல',788,'like the hand']],forms:['தற்று','போல','போலும்','அனைத்து','அனைய']},
 {id:'best',l:6,form:'தலை',name:'Is the highest',gist:'a verdict: “is the best, foremost”',
  body:'தலை “head” closes many kurals as a verdict, “… is the highest”: செல்வத்து ளெல்லாந் தலை “(it) is foremost among all wealth”.',
  ex:[['தலை',411,'is foremost'],['தலை',151,'is the highest (virtue)']],forms:['தலை']},
 {id:'say',l:6,form:'என்ப · என்னும் · என்பது',name:'They say, called',gist:'quoting: “they say, called”',
  body:'The verb என் “say” quotes and names: என்ப “(they) say”; என்னும் “called, which is called”; என்பது “the saying that”. எனக் கேட்ட “who heard (him) called …” uses it too.',
  ex:[['என்பது',467,'saying that'],['என்னும்',74,'called'],['என்ப',60,'(they) say']],forms:['என்னும்','என்பது','என்ப','என்று','என்பார்']}
];
const PBY={};PATTERNS.forEach(p=>PBY[p.id]=p);
const PLESSONS=[
 {id:'p1',n:1,ta:'அறிவுரை',title:'Advice and the doing',ids:['opt','nopt','vn']},
 {id:'p2',n:2,ta:'நிபந்தனை',title:'If, even if, because',ids:['cond','conc','cause']},
 {id:'p3',n:3,ta:'நிகழ்வு',title:'Will, is done, must',ids:['fut','pass','must']},
 {id:'p4',n:4,ta:'எதிர்மறை',title:'Not, and without',ids:['neg','negn','lack']},
 {id:'p5',n:5,ta:'செய்வோர்',title:'Doers and qualities',ids:['they','he','ness']},
 {id:'p6',n:6,ta:'சிறுசொல்',title:'Small words, big jobs',ids:['um','emph','like','best','say']}
];
let PCOUNT=null;
// how often a pattern's commonest forms occur, counted foot by foot in the whole text
function patternCount(id){
  if(!PCOUNT){PCOUNT={};const f=kFreq();PATTERNS.forEach(p=>PCOUNT[p.id]=p.forms.reduce((a,w)=>a+(f.get(w)||0),0))}
  return PCOUNT[id]||0;
}
let KF=null;
const firstKural=new Map();
// how often each foot occurs in the Kural (punctuation stripped)
function kFreq(){
  if(KF)return KF;KF=new Map();
  for(let n=1;n<=K_N;n++)for(const c of kuralAt(n).cirs){
    const w=taKey(c);if(!w)continue;
    if(!KF.has(w))firstKural.set(w,n);
    KF.set(w,(KF.get(w)||0)+1);
  }
  return KF;
}

/* ───────────── stages ───────────── */
const STAGES=[
 {n:1,ta:'ஒலி',title:'Sound',lever:'Ear and voice first',
  why:'The method starts with the gross before the subtle: the ear and the voice before meaning. Learn the sounds of the script with words from the Kural, train your ear on the sounds Tamil keeps apart, and shadow your first kural.'},
 {n:2,ta:'உரை',title:'Worked kurals',lever:'Worked examples, then fading',
  why:'A beginner learns best from fully worked examples. Worked kurals are explained word by word. As you go, more of the explanation is held back until you have tried it yourself. Between them come the patterns that recur all through the Kural, one idea at a time.'},
 {n:3,ta:'முப்பால்',title:'The whole Kural',lever:'One chapter at a time',
  why:'Take up one chapter and give it your attention until it is yours: hear each kural, guess its meaning before you look, check, gather the words worth keeping, explain it in your own words, and let spaced recall do the rest. Then choose the next chapter.'},
 {n:4,ta:'நேர்ப்பொருள்',title:'Direct meaning',lever:'Drop the translation',
  why:'Once twenty kurals are in your long-term recall, start reading and explaining in Tamil alone, and spend a quarter of your time on fluency: known kurals only, faster, with no English in between.'}
];
const S2_SEQ=[1,7,391,'p1',396,34,100,'p4',66,69,108,80,72,131,'p5',788,314,423,411,202,'p3',467,619,666,'p2',972,20,595,151,'p6']
  .map(x=>typeof x==='number'?{kind:'worked',n:x,id:'k'+x}:{kind:'pattern',id:x});
const WORKED=S2_SEQ.filter(x=>x.kind==='worked').map(x=>x.n);
// how much of a worked example is shown: the first six in full, then half the glosses, then none until you have tried
function fadeOf(n){const i=WORKED.indexOf(n);return i<0||i<6?'full':i<13?'half':'try'}
const s1Done=()=>SOUND_LESSONS.every(s=>nodeDone(s.id));
const s2Done=()=>S2_SEQ.every(x=>nodeDone(x.id));
const s4Open=()=>kKnown().length>=20;
function curStage(){return !s1Done()?1:!s2Done()?2:s4Open()?4:3}
function skipStage(n,on){
  const ids=n===1?SOUND_LESSONS.map(s=>s.id):S2_SEQ.map(x=>x.id);
  const t=Date.now();
  for(const id of ids){
    if(on&&!nodeDone(id))state.done[id]={on:true,t,skip:1};
    else if(!on&&state.done[id]?.skip)state.done[id]={on:false,t};
  }
  if(on&&ids.includes(state.pick.id))state.pick={t};
  persist();
}

/* ───────────── the anchor chapter ───────────── */
const ancCh=()=>(state.anc&&state.anc.c)||0;
function setAnchor(c){state.anc={c:+c,t:Date.now()};persist()}
const chTested=c=>chKurals(c).filter(n=>kp(n)>=2).length;
// feet you already know: those of kurals you have tested, and your words
function knownFeet(){
  const s=new Set();
  for(const k in state.kr)if(kp(+k)>=2)kuralAt(+k).cirs.forEach(c=>s.add(c.replace(/[^஀-௿]/g,'')));
  wdLive().forEach(id=>s.add(state.wd[id].ta));
  return s;
}
// share of a chapter's feet that recur elsewhere in the Kural, or that you know
function familiarity(c,known){
  const f=kFreq();let k=0,t=0;
  chKurals(c).forEach(n=>kuralAt(n).cirs.forEach(x=>{const w=x.replace(/[^஀-௿]/g,'');t++;if((f.get(w)||0)>=2||known.has(w))k++}));
  return t?k/t:0;
}
function suggestAnchors(k){
  const known=knownFeet(),out=[];
  for(let c=1;c<=K_CH;c++)if(chTested(c)<10&&c!==ancCh())out.push({c,f:familiarity(c,known)});
  return out.sort((a,b)=>b.f-a.f||a.c-b.c).slice(0,k||5);
}

/* ───────────── the pearl: the one new thing a sitting works on ───────────── */
function pearlDone(p){return !p||(p.kind==='kural'?kp(p.n)>=2:nodeDone(p.id))}
function nextPearl(){
  if(auditHold())return null;
  const pk=state.pick;if(pk.kind&&(pk.repeat||!pearlDone(pk)))return pk;
  const s=SOUND_LESSONS.find(x=>!nodeDone(x.id));if(s)return{kind:'sound',id:s.id};
  const w=S2_SEQ.find(x=>!nodeDone(x.id));if(w)return w.kind==='worked'?{kind:'worked',n:w.n,id:w.id}:{kind:'pattern',id:w.id};
  let c=ancCh();if(!c||chTested(c)>=10){const s2=suggestAnchors(1)[0];c=s2?s2.c:0}
  if(!c)return null;
  const n=chKurals(c).find(x=>kp(x)<2);
  return n?(BY_N[n]&&!nodeDone('k'+n)?{kind:'worked',n,id:'k'+n,c}:{kind:'kural',n,c}):null;
}
function pickPearl(p){
  const t=Date.now();
  state.pick=p?{...p,repeat:pearlDone(p),t}:{t};
  persist();
}
function pearlInfo(p){
  if(!p)return null;
  if(p.kind==='sound'){const L=SOUND_LESSONS.find(x=>x.id===p.id);return{eyebrow:'Sound · '+L.ta,title:L.title,stage:1}}
  if(p.kind==='pattern'){const L=PLESSONS.find(x=>x.id===p.id);return{eyebrow:'Pattern lesson '+L.n+' · '+L.ta,title:L.title,stage:2}}
  const K=kuralAt(p.n),C=chapterAt(K.ch);
  if(p.kind==='worked'&&BY_N[p.n])return{eyebrow:'Worked kural · '+fadeLabel(fadeOf(p.n)),title:`Kural ${p.n} · ${BY_N[p.n].theme}`,stage:2};
  return{eyebrow:`Chapter ${K.ch} · ${C.ta}`,title:`Kural ${p.n}`,sub:C.en,stage:3};
}
const fadeLabel=f=>f==='full'?'fully worked':f==='half'?'half worked':'try first';

/* ───────────── the four strands ───────────── */
const STRANDS=[
 {k:'i',name:'Input',long:'Meaning-focused input',vk:'Shravana',ta:'சிரவணம்',d:'Hearing and reading kurals for their meaning.'},
 {k:'l',name:'Study',long:'Language-focused learning',vk:'Manana',ta:'மனனம்',d:'Sounds, words, patterns and recall.'},
 {k:'o',name:'Output',long:'Meaning-focused output',vk:'Own words',ta:'ஆக்கம்',d:'Explaining and teaching back in your own words.'},
 {k:'u',name:'Fluency',long:'Fluency development',vk:'Known only',ta:'நிதித்தியாசனம்',d:'Known kurals only, faster, with no new material.'}
];
function weekLog(days){const o={f:0,i:0,l:0,o:0,u:0,n:0,w:0};for(let i=0;i<(days||7);i++){const d=new Date();d.setDate(d.getDate()-i);const x=logOn(dayKey(d));for(const k in o)o[k]+=x[k]||0}return o}
// strands from most behind to most ahead of an even 25% each this week
function strandOrder(){const w=weekLog(7),t=STRANDS.reduce((a,s)=>a+w[s.k],0)||1;return STRANDS.map(s=>({k:s.k,share:w[s.k]/t})).sort((a,b)=>a.share-b.share).map(x=>x.k)}

/* ───────────── sittings ───────────── */
const LENS={
 short:{label:'Short',minutes:35,breath:2,focus:15,teach:5,rest:12},
 std:{label:'Standard',minutes:55,breath:3,focus:30,teach:7,rest:12},
 deep:{label:'Deep',minutes:90,breath:4,focus:62,teach:9,rest:13}
};
function planSitting(lenKey){
  const lens=LENS[lenKey]||LENS.std,items=[];
  gaps().slice(0,2).forEach(g=>items.push({kind:'gap',g,strand:'l',est:3}));
  const P=nextPearl();
  if(P){items.push({kind:'pearl',p:P,strand:'l',est:P.kind==='sound'||P.kind==='pattern'?10:12});
    if(P.kind==='kural'||P.kind==='worked')items.push({kind:'output',n:P.n,strand:'o',est:5})}
  const dueK=kDue().filter(n=>!P||n!==P.n),dueW=wdDue(),known=kKnown().filter(n=>!P||n!==P.n);
  const rest=[];
  if(dueK.length||dueW.length)rest.push({kind:'review',ks:dueK.slice(0,6),ws:dueW.slice(0,10),strand:'l',est:Math.min(14,Math.round(dueK.length*1.2+dueW.length*.4)+1)});
  if(known.length>=3)rest.push({kind:'fluency',ks:shuffle(known).slice(0,4),strand:'u',est:4});
  const rc=readChapter();if(rc)rest.push({kind:'input',c:rc,strand:'i',est:6});
  const ord=strandOrder();rest.sort((a,b)=>ord.indexOf(a.strand)-ord.indexOf(b.strand));
  items.push(...rest);
  let t=0;items.forEach(it=>{it.fits=t+it.est<=lens.focus;t+=it.est});
  return{lenKey,lens,items,pearl:P,target:targetText(P,items)};
}
// a chapter to read straight through: the anchor once you have met some of it, else one you have studied
function readChapter(){
  const c=ancCh();if(c&&chTested(c)>=2)return c;
  const cs=[];for(let k=1;k<=K_CH;k++)if(chTested(k)>=1)cs.push(k);
  return cs.length?pick(cs):(c&&chTested(c)?c:0);
}
function targetText(P,items){
  if(P){const I=pearlInfo(P);return P.kind==='kural'||P.kind==='worked'?`Make ${I.title.split(' · ')[0]} my own`:`Learn: ${I.title}`}
  if(items.some(i=>i.kind==='review'))return 'Review what is due, slowly and well';
  return 'Read and recite what I already know';
}

/* ───────────── gaps from the last teach-back ───────────── */
function setGaps(items){state.gap={t:Date.now(),items:items||[]};persist()}
const gaps=()=>(state.gap&&state.gap.items)||[];

/* ───────────── audits ───────────── */
const AUDIT_EVERY=28*DAY;
function lastAudit(){let r=null;for(const k in state.aud){const a=state.aud[k];if(a&&(!r||a.t>r.t))r=a}return r}
function firstSitDay(){const ds=Object.keys(state.log).filter(d=>logOn(d).n>0).sort();return ds[0]||null}
// days until the next audit is due (0 or less: due now), or null before the first sitting
function auditDueIn(){
  const la=lastAudit(),fs=firstSitDay();
  const base=la?la.t:fs?new Date(fs+'T12:00:00').getTime():null;
  return base==null?null:Math.ceil((base+AUDIT_EVERY-Date.now())/DAY);
}
function auditHold(){const la=lastAudit();return !!(la&&la.pass===false&&!la.lifted&&Date.now()<la.t+7*DAY)}
function liftHold(){const la=lastAudit();if(la){la.lifted=1;la.t2=Date.now();persist()}}
