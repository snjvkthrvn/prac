/* ───────────── the method: assimilation, stages, strands, planner, audits ─────────────
   Every mantiram passes through the Vedantic and Siddha cycle the method builds on:
   Shravana (hear it attentively) → Manana (test it: guess, reconstruct, check) → Nididhyasana (live with it: spaced recall).
   A mantiram is "assimilated" once it has survived five spaced recalls, the last a fortnight after the one before. */
const IVL=[0,1,2,4,8,16,32,64,128];
const PHASE=['New','Heard','Tested','Internalising','Assimilated'];
const kOf=n=>state.kr[n]||{};
const kp=n=>kOf(n).p||0;
const kAssim=n=>kp(n)>=3&&(kOf(n).b||0)>=5;
const kStage=n=>kAssim(n)?4:kp(n);
function kSet(n,o){state.kr[n]=Object.assign({},kOf(n),o,{t:Date.now()})}
function kHeard(n){if(kp(n)<1)kSet(n,{p:1})}
// a recall of a mantiram: right every time → its next review moves further out; a slip → back soon.
// Lifecycle: Heard (p1) --initial study--> Tested (p2, first spaced recall tomorrow)
//   --spaced recalls--> Internalising (p3); assimilated after five spaced recalls (b>=5),
//   the gaps between recalls running 1, 2, 4, 8, 16 days.
function kReview(n,ok){
  const o=kOf(n),now=Date.now();let b=o.b||0;
  if(ok&&(o.p||0)<2){kSet(n,{p:2,b:0,d:now+DAY});return}
  // Re-reading a known mantiram is welcome practice, but it isn't a spaced recall.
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
function accAdd(tag){const o=state.acc[tag]||(state.acc[tag]={n:0});o.n++;o.t=Date.now();persist()}

/* ───────────── the commonest building blocks of the Tirumantiram ─────────────
   The Tirumantiram has 29,006 distinct feet across 48,824 metrical feet. Learning isolated words by
   frequency alone is slow; what recurs everywhere is Tirumular's poetic grammar and core Siddha/Shaiva
   vocabulary. Every pattern below is counted directly in the 3,047-verse corpus. */
const PATTERNS=[
 {id:'min',l:1,form:'-மின் · -மின்கள்',name:'Do! Contemplate!',gist:'direct counsel: “do this! (plural)”',
  body:'Tirumular addresses seekers directly with -மின் or -மின்கள் on a verb stem: நினை “think” becomes நினைமின் “contemplate!”; அறு “cut” becomes அறுமின்கள் “cut off!”. In modern Tamil this became -உங்கள்.',
  ex:[['நினைமின்',2104,'think! hold in mind!'],['பாடுமின்',1445,'sing!'],['பணிமின்',1445,'bow in humility!'],['அறுமின்கள்',2615,'cut off! sever!']],
  forms:['நினைமின்','பாடுமின்','பணிமின்','அறுமின்கள்','ஏத்துமின்','தொழுமின்','கேண்மின்','கொண்மின்','நின்மின்']},
 {id:'vn',l:1,form:'-அல் · -தல்',name:'The doing of …',gist:'a verb made a noun: “seeing, hearing, reflecting”',
  body:'-அல், -தல் or -த்தல் turns a verb into an action noun: காண் becomes காண்டல் “seeing”; கேள் becomes கேட்டல் “attentive listening”; சிந்தி becomes சிந்தித்தல் “reflecting”.',
  ex:[['காண்டல்',139,'seeing, beholding'],['செப்பல்',139,'speaking, uttering'],['கேட்டல்',139,'listening'],['சிந்தித்தல்',139,'reflecting deeply']],
  forms:['காண்டல்','செப்பல்','கேட்டல்','சிந்தித்தல்','நிற்றல்','அமைத்தல்','இருக்கலும்']},
 {id:'opt',l:1,form:'-க · வாழ்க',name:'May it flourish!',gist:'blessing or universal wish: “may it prosper”',
  body:'-க on a verb expresses blessing or universal counsel: வாழ் “live, prosper” becomes வாழ்க and வாழ்கவே “may it flourish forever!”, closing the entire Tirumantiram.',
  ex:[['வாழ்க',3047,'may (the sacred feet) flourish!'],['வாழ்கவே',3047,'may they flourish indeed!']],
  forms:['வாழ்க','வாழ்கவே','செய்க']},
 {id:'cond',l:2,form:'-இல் · -இன்',name:'If, when …',gist:'a condition: “if one does …”',
  body:'On a verb stem, -இல் or -இன் (often -இடின் / -இடிற்) means “if”: அழி becomes அழியில் “if it perishes”; வாங்கு becomes வாங்கிடிற் “if one draws inward”; ஒடுங்கு becomes ஒடுங்கில் “if the five settle”.',
  ex:[['அழியில்',724,'if (the body) breaks down'],['வாங்கிடிற்',578,'if one draws inward'],['ஒடுங்கில்',2035,'if (they) settle'],['கண்டிடின்',689,'if one beholds']],
  forms:['அழியில்','வாங்கிடிற்','ஒடுங்கில்','கண்டிடின்','தோதிடின்','பெருக்கிற்','சுருக்கிற்','அறையில்']},
 {id:'conc',l:2,form:'-இனும்',name:'Even if …',gist:'a concession: “even if, though”',
  body:'-இன் + -உம் gives “even if, although”: தேடு “search” becomes தேடினும் “even if you search everywhere”; ஆயினும் means “even if it be so”.',
  ex:[['தேடினும்',5,'even if one searches'],['ஆயினும்',8,'yet, even so'],['பெய்யினும்',553,'even if rain pours down']],
  forms:['தேடினும்','ஆயினும்','பெய்யினும்','டாயினும்','கொதிக்கினும்','பேசினும்']},
 {id:'inst',l:2,form:'-ஆல் · -ஆலே',name:'By, through',gist:'means or cause: “by means of …”',
  body:'-ஆல் or stretched metrically to -ஆலே marks the instrument or cause: அருளால் “by grace”; ஓரெழுத்தாலே (cut as ஓரெழுத் தாலே) “through a single letter”.',
  ex:[['அருளால்',64,'by the Lord’s grace'],['தாலே',885,'by means of (that letter)']],
  forms:['அருளால்','தாலே','யாலே','னாலே','ளாலே','அதனால்']},
 {id:'ame',l:3,form:'ஆமே · மாமே · தாமே',name:'It becomes indeed',gist:'Tirumular’s closing cadence: “it is / becomes possible”',
  body:'ஆம் (from ஆகும் “becomes, is possible”) + emphatic -ஏ closes hundreds of mantirams. After a final ம், வ் or ய் glide it appears in the last foot as மாமே, வாமே, யாமே, லாமே or னாமே.',
  ex:[['மாமே',552,'indeed it constitutes'],['வாமே',571,'indeed it is (that mark)'],['தாமே',576,'it is indeed (the five letters)']],
  forms:['ஆமே','மாமே','வாமே','யாமே','லாமே','னாமே','தாமே']},
 {id:'pres',l:3,form:'-கின்ற-',name:'Is doing now',gist:'present action: “is tending, is rising”',
  body:'-கின்ற்- marks live, ongoing action in the present: கெடுகின்றான் “he is ruining himself”; முளைக்கின்ற “sprouting now”; ஓம்புகின்றேனே (cut as தோம்புகின் றேனே) “I am cherishing it”.',
  ex:[['கெடுகின்றான்',2355,'he ruins himself'],['முளைக்கின்ற',885,'sprouting, dawning'],['போற்றுகின்',884,'I praise (cut before றேன்)']],
  forms:['கெடுகின்றான்','முளைக்கின்ற','போற்றுகின்','ஆகின்ற','எழுகின்ற','அழிகின்ற','இருக்கின்ற']},
 {id:'fut',l:3,form:'-உம் on a verb',name:'Does, will …',gist:'timeless law or future: “does, will …”',
  body:'On a verb, -உம் states a steady law or what will happen: நிற்கும் “stands, abides”; சுருக்கும் “contracts, grows still”; பிடிக்கும் “regulates, holds”.',
  ex:[['நிற்கும்',523,'stands, abides'],['சுருக்கும்',2036,'it contracts, settles'],['பிடிக்கும்',571,'guiding, holding to measure']],
  forms:['நிற்கும்','சுருக்கும்','பிடிக்கும்','காணுமே','மாகும்','சாரும்','அணையும்']},
 {id:'illai',l:4,form:'இல்லை · இலார்',name:'There is none · without',gist:'absence: “there is no …, those without”',
  body:'இல்லை denies existence (“there is none”); இலார் means “those without”: அறிவிலார் “those without discernment”; கேடில்லை “there is no harm”; நமனில்லை “no fear of death”.',
  ex:[['இல்லை',5,'there is none'],['அறிவிலார்',270,'those without discernment'],['கேடில்லை',2355,'no harm at all'],['நமனில்லை',2104,'there is no death to fear']],
  forms:['இல்லை','வாரில்லை','அறிவிலார்','கேடில்லை','நமனில்லை','மில்லை']},
 {id:'negv',l:4,form:'-ஆமல் · -கிலார்',name:'Without doing · cannot',gist:'negative action: “without …, fail to know”',
  body:'-ஆமல் / -ஆமே means “without doing” (நாணாமே “without shrinking”, மங்காமற் “without dimming”). Classical -கில்- + -ஆர் in அறிகிலார் means “they cannot / do not realize”.',
  ex:[['அறிகிலார்',270,'they do not realize'],['நாணாமே',2104,'without hesitation'],['மங்காமற்',1666,'without dimming']],
  forms:['அறிகிலார்','நாணாமே','மங்காமற்','யறியாமற்','தங்கா','எண்ணிலா']},
 {id:'mala',l:4,form:'மலம் · நின்மலன் · மாசிலான்',name:'Taint and the Spotless',gist:'Shaiva key: “conditioning taint vs. spotless clarity”',
  body:'மலம் or மாசு names the triple conditioning (மும்மலம்: ஆணவம் ego-contraction, கன்மம் compulsive action-trace, மாயை cosmic matrix) that clouds awareness; நின்மலன், மலமிலான் and மாசிலான் name the spotless state.',
  ex:[['நின்மலன்',1812,'the Spotless One'],['மாசிலான்',554,'one free of inner blemish'],['மலமிலான்',3047,'He who has no taint']],
  forms:['நின்மலன்','மாசிலான்','மலமிலான்','மலமறுத்']},
 {id:'they',l:5,form:'-ஆர் · -ஓர்',name:'Those who …',gist:'seekers and sages: “those who …”',
  body:'-ஆர், -வார் and -ஓர் name people by how they live and know: அடியார் “devotees”; பெரியார் “the great”; சித்தர் “accomplished Siddhars”.',
  ex:[['அடியார்',48,'devotees, seekers'],['பெரியார்',545,'the great, the wise'],['சித்தர்',124,'the Siddhars']],
  forms:['அடியார்','பெரியார்','சித்தர்','சித்தர்கள்','வார்க்கே','தாரே','றாரே']},
 {id:'ul',l:5,form:'உள் · உள்ளே',name:'Within, inside',gist:'the inward turn: “within the body / mind”',
  body:'Tirumular constantly redirects the gaze from outer wandering to உள் / உள்ளே “within”: மூன்றினுள் “within the three”, உடம்புளே “right inside the body”, துள்ளே / னுள்ளே “deep within it”.',
  ex:[['உள்ளே',53,'within, inside'],['மூன்றினுள்',1,'within the three'],['உடம்புளே',725,'right within the body']],
  forms:['உள்ளே','துள்ளே','னுள்ளே','மூன்றினுள்','உடம்புளே','குள்ளே']},
 {id:'emph',l:5,form:'-ஏ · தானே',name:'Alone · itself · indeed',gist:'pinpoint emphasis: “that very thing, alone”',
  body:'-ஏ pins a word down with unmistakable precision: அன்பே சிவம் “love itself is Shiva”, ஒன்றே குலமும் “one alone is humanity”. தானே (“itself / He alone / indeed”) is the single commonest foot in the whole Tirumantiram (471×).',
  ex:[['தானே',1,'Himself alone (471× in the text)'],['அன்பே',270,'love itself'],['ஒன்றே',2104,'one alone'],['ஒருவனே',2104,'One Being alone']],
  forms:['தானே','அன்பே','ஒன்றே','ஒருவனே','நன்றே','றானே','வாறே']},
 {id:'pati',l:6,form:'சிவம் · நந்தி · ஈசன்',name:'Pati — Reality & Guru',gist:'Siddha key: “supreme Consciousness and primal Guru”',
  body:'In Shaiva Siddhanta, பதி (Pati) is unbounded Consciousness. Tirumular calls It சிவம் (auspicious awareness), ஈசன் / அரன் (the Lord), and நந்தி (Shiva appearing directly as the illuminating Guru of his lineage).',
  ex:[['சிவம்',270,'Shiva, auspicious awareness'],['நந்தி',99,'Nandi, the primal Guru'],['ஈசன்',8,'the Lord (Eesan)']],
  forms:['சிவம்','நந்தி','ஈசன்','ஈசனை','பராபரன்','உத்தமன்']},
 {id:'pasu',l:6,form:'உள்ளம் · சித்தம் · சீவன்',name:'Pasu — Mind & Living Soul',gist:'Siddha key: “inner mind-field and individual life”',
  body:'பசு (Pasu) or சீவன் is individual conscious life; உள்ளம், சித்தம், சிந்தை and புந்தி name the layers of the inner instrument (அந்தக்கரணம்) that either scatter outward into mirages or settle into temple-like clarity.',
  ex:[['உள்ளம்',1823,'the inner mind / heart'],['சித்தத்து',2104,'within the chittam'],['சீவன்',1823,'living awareness (jiva)'],['புந்தி',598,'discerning intellect (buddhi)']],
  forms:['உள்ளம்','சித்தத்து','சிந்தை','புந்தி','சீவன்']},
 {id:'pasam',l:6,form:'பாசம் · மாயை · ஆசை',name:'Pasam — Tether & Craving',gist:'Siddha key: “ropes of conditioning and craving”',
  body:'பாசம் (“rope, tether”) binds Pasu until seen clearly: மாயை (experiential matrix / projection), வினை (karmic momentum), and ஆசை (compulsive outcome-grasping).',
  ex:[['பாசம்',49,'the tether, bond'],['மாயை',331,'maya, conditioned appearance'],['ஆசை',2615,'grasping craving']],
  forms:['பாசம்','மாயை','ஆசை','வினைகளுஞ்']},
 {id:'yoga',l:6,form:'ஆதனம் · பிராணன் · சமாதி',name:'Yoga — Seat, Breath, Stillness',gist:'Siddha key: “embodied posture, vital breath, absorption”',
  body:'Tantiram 3 maps operational mind-training from gross to subtle: ஆதனம் (unstrained seat), பிராணன் / வாயு (rhythmic vital breath), தாரணை & தியானம் (focused continuity), into சமாதி (unwavering stillness).',
  ex:[['ஆதனம்',552,'steady posture (asana)'],['பிராணன்',567,'vital breath (prana)'],['தியானஞ்',552,'sustained contemplation'],['சமாதி',552,'unwavering absorption']],
  forms:['ஆதனம்','பிராணன்','வாயு','தாரணை','தியானஞ்','சமாதி']},
 {id:'jnana',l:6,form:'ஞானம் · சோதி · தெளிவு',name:'Jnana — Knowing, Light, Clarity',gist:'Siddha key: “direct realization, inner light, lucidity”',
  body:'The fruit of Shravana, Manana and Nididhyasana is not memorized jargon but தெளிவு (unmuddied lucidity), சோதி (inner radiance), and மெய்ஞ்ஞானம் (tested, embodied knowing).',
  ex:[['ஞானம்',30,'direct knowing'],['மெய்ஞ்ஞானஞ்',724,'true embodied wisdom'],['சோதி',91,'radiant inner light'],['தெளிவு',139,'crystal clarity']],
  forms:['ஞானம்','மெய்ஞ்ஞானஞ்','சோதி','தெளிவு']}
];
const PBY={};PATTERNS.forEach(p=>PBY[p.id]=p);
const PLESSONS=[
 {id:'p1',n:1,ta:'ஏவல் · செயல்',title:'Direct counsel and action',ids:['min','vn','opt']},
 {id:'p2',n:2,ta:'நிபந்தனை',title:'If, even if, by means of',ids:['cond','conc','inst']},
 {id:'p3',n:3,ta:'நிகழ்வு · முடிவு',title:'Ongoing action and verse closings',ids:['ame','pres','fut']},
 {id:'p4',n:4,ta:'எதிர்மறை · மாசின்மை',title:'Negation and freedom from taint',ids:['illai','negv','mala']},
 {id:'p5',n:5,ta:'உள்ளும் உறுதியும்',title:'Seekers, turning inward, emphasis',ids:['they','ul','emph']},
 {id:'p6',n:6,ta:'சித்தர் திறவுகோல்',title:'Five Siddha and Shaiva keys',ids:['pati','pasu','pasam','yoga','jnana']}
];
let PCOUNT=null;
function patternCount(id){
  if(!PCOUNT){PCOUNT={};const f=kFreq();PATTERNS.forEach(p=>PCOUNT[p.id]=p.forms.reduce((a,w)=>a+(f.get(w)||0),0))}
  return PCOUNT[id]||0;
}
let KF=null;
function kFreq(){
  if(KF)return KF;KF=new Map();
  for(let n=1;n<=K_N;n++)for(const c of kuralAt(n).cirs){const w=c.replace(/[^஀-௿]/g,'');if(w)KF.set(w,(KF.get(w)||0)+1)}
  return KF;
}

/* ───────────── stages ───────────── */
const STAGES=[
 {n:1,ta:'ஒலி',title:'Sound',lever:'Ear and voice first',
  why:'The method starts with the gross before the subtle: the ear and the voice before meaning. Learn the sounds of the script with words from the Tirumantiram, train your ear on the pairs Tamil keeps apart, and shadow your first four-line mantiram.'},
 {n:2,ta:'உரை',title:'Worked mantirams',lever:'Worked examples, then fading',
  why:'A beginner learns best from fully worked examples. Twenty-four landmark mantirams across Payiram and all nine Tantirams are unpacked word by word, with grammar and three-layer Siddha notes. As you go, glosses fade until you try first.'},
 {n:3,ta:'ஒன்பது தந்திரம்',title:'The nine Tantirams',lever:'One anchor section at a time',
  why:'Take up one section (Adhikaram) and work through it in manageable packets: hear each mantiram, write your own reading before any breakdown, gather recurring words, explain it in your own words, and let spaced recall assimilate it.'},
 {n:4,ta:'நேர்ப்பொருள்',title:'Direct meaning',lever:'Drop the translation',
  why:'Once twenty mantirams are in your long-term recall, read and explain in Tamil alone, and give a quarter of your time to fluency: known mantirams recited smoothly from their opening foot, with no English in between.'}
];
const S2_SEQ=[1,270,252,'p1',2104,724,725,'p4',139,552,571,578,'p5',1823,2036,99,'p3',411,885,903,1445,'p2',1604,1666,2290,2355,2615,2799,2937,'p6']
  .map(x=>typeof x==='number'?{kind:'worked',n:x,id:'k'+x}:{kind:'pattern',id:x});
const WORKED=S2_SEQ.filter(x=>x.kind==='worked').map(x=>x.n);
function fadeOf(n){const i=WORKED.indexOf(n);return i<0||i<6?'full':i<13?'half':'try'}
const s1Done=()=>SOUND_LESSONS.every(s=>nodeDone(s.id));
const s2Done=()=>S2_SEQ.every(x=>nodeDone(x.id));
const s4Open=()=>kKnown().length>=20;
function curStage(){return !s1Done()?1:!s2Done()?2:s4Open()?4:3}
function skipStage(n,on){
  const ids=n===1?SOUND_LESSONS.map(s=>s.id):S2_SEQ.map(x=>x.id);
  ids.forEach(id=>{if(on){if(!nodeDone(id))markNode(id,true,{skip:1})}else if((state.done[id]||{}).skip)markNode(id,false,{skip:0})});
}

/* ───────────── the anchor section (variable-length Adhikarams across 230 sections) ───────────── */
const ancCh=()=>(state.anc&&state.anc.c)||0;
function setAnchor(c){state.anc={c:+c,t:Date.now()};persist()}
const chTested=c=>chKurals(c).filter(n=>kp(n)>=2).length;
const chDone=c=>{const ns=chKurals(c);return ns.length>0&&chTested(c)>=ns.length};
function knownFeet(){
  const s=new Set();
  for(const k in state.kr)if(kp(+k)>=2)kuralAt(+k).cirs.forEach(c=>s.add(c.replace(/[^஀-௿]/g,'')));
  wdLive().forEach(id=>s.add(state.wd[id].ta));
  return s;
}
function familiarity(c,known){
  const f=kFreq(),ns=chKurals(c);let k=0,t=0;
  ns.forEach(n=>kuralAt(n).cirs.forEach(x=>{const w=x.replace(/[^஀-௿]/g,'');t++;if((f.get(w)||0)>=2||known.has(w))k++}));
  // Gently prefer approachable sections (4–25 mantirams) when suggesting an anchor
  const lenBonus=ns.length>=4&&ns.length<=25?0.05:ns.length>40?-0.05:0;
  return (t?k/t:0)+lenBonus;
}
function suggestAnchors(k){
  const known=knownFeet(),out=[];
  for(let c=1;c<=K_CH;c++)if(!chDone(c)&&c!==ancCh())out.push({c,f:familiarity(c,known)});
  return out.sort((a,b)=>b.f-a.f||a.c-b.c).slice(0,k||5);
}

/* ───────────── the pearl: the one new thing a sitting works on ───────────── */
function pearlDone(p){return !p||(p.kind==='kural'?kp(p.n)>=2:nodeDone(p.id))}
function nextPearl(){
  if(auditHold())return null;
  const pk=state.pick;if(pk&&pk.kind&&!pearlDone(pk))return pk;
  const s=SOUND_LESSONS.find(x=>!nodeDone(x.id));if(s)return{kind:'sound',id:s.id};
  const w=S2_SEQ.find(x=>!nodeDone(x.id));if(w)return w.kind==='worked'?{kind:'worked',n:w.n,id:w.id}:{kind:'pattern',id:w.id};
  let c=ancCh();if(!c||chDone(c)){const s2=suggestAnchors(1)[0];c=s2?s2.c:0}
  if(!c)return null;
  const n=chKurals(c).find(x=>kp(x)<2);
  return n?(BY_N[n]&&!nodeDone('k'+n)?{kind:'worked',n,id:'k'+n,c}:{kind:'kural',n,c}):null;
}
function pickPearl(p){state.pick=Object.assign({},p,{t:Date.now()});persist()}
function pearlInfo(p){
  if(!p)return null;
  if(p.kind==='sound'){const L=SOUND_LESSONS.find(x=>x.id===p.id);return{eyebrow:'Sound · '+L.ta,title:L.title,stage:1}}
  if(p.kind==='pattern'){const L=PLESSONS.find(x=>x.id===p.id);return{eyebrow:'Pattern lesson '+L.n+' · '+L.ta,title:L.title,stage:2}}
  const K=kuralAt(p.n),C=chapterAt(K.ch);
  if(p.kind==='worked'&&BY_N[p.n])return{eyebrow:'Worked mantiram · '+fadeLabel(fadeOf(p.n)),title:`Mantiram ${p.n} · ${BY_N[p.n].theme}`,stage:2};
  return{eyebrow:`Section ${K.ch} · ${C.ta}`,title:`Mantiram ${p.n}`,sub:C.en,stage:3};
}
const fadeLabel=f=>f==='full'?'fully worked':f==='half'?'half worked':'try first';

/* ───────────── the four strands ───────────── */
const STRANDS=[
 {k:'i',name:'Input',long:'Meaning-focused input',vk:'Shravana',ta:'சிரவணம்',d:'Hearing and reading mantirams for their meaning.'},
 {k:'l',name:'Study',long:'Language-focused learning',vk:'Manana',ta:'மனனம்',d:'Sounds, words, patterns, sandhi and recall.'},
 {k:'o',name:'Output',long:'Meaning-focused output',vk:'Own words',ta:'ஆக்கம்',d:'Explaining and teaching back in your own words.'},
 {k:'u',name:'Fluency',long:'Fluency development',vk:'Known only',ta:'நிதித்தியாசனம்',d:'Known mantirams only, recited smoothly with no new material.'}
];
function weekLog(days){const o={f:0,i:0,l:0,o:0,u:0,n:0,w:0};for(let i=0;i<(days||7);i++){const d=new Date();d.setDate(d.getDate()-i);const x=logOn(dayKey(d));for(const k in o)o[k]+=x[k]||0}return o}
function strandOrder(){const w=weekLog(7),t=STRANDS.reduce((a,s)=>a+w[s.k],0)||1;return STRANDS.map(s=>({k:s.k,share:w[s.k]/t})).sort((a,b)=>a.share-b.share).map(x=>x.k)}

/* ───────────── sittings ───────────── */
const LENS={
 short:{label:'Short',breath:2,focus:15,teach:5,rest:12,d:'About 35 minutes, for keeping things fresh. A maintenance sitting, not the full protocol.'},
 std:{label:'Standard',breath:3,focus:30,teach:7,rest:12,d:'About 55 minutes.'},
 deep:{label:'Deep',breath:4,focus:62,teach:9,rest:13,d:'The full 90-minute session from the method.'}
};
function planSitting(lenKey){
  const lens=LENS[lenKey]||LENS.std,items=[];
  gaps().slice(0,2).forEach(g=>items.push({kind:'gap',g,strand:'l',est:4}));
  const P=nextPearl();
  if(P){items.push({kind:'pearl',p:P,strand:'l',est:P.kind==='sound'||P.kind==='pattern'?10:13});
    if(P.kind==='kural'||P.kind==='worked')items.push({kind:'output',n:P.n,strand:'o',est:5})}
  const dueK=kDue().filter(n=>!P||n!==P.n),dueW=wdDue(),known=kKnown().filter(n=>!P||n!==P.n);
  const rest=[];
  if(dueK.length||dueW.length)rest.push({kind:'review',ks:dueK.slice(0,5),ws:dueW.slice(0,10),strand:'l',est:Math.min(14,Math.round(dueK.length*1.5+dueW.length*.4)+1)});
  if(known.length>=3)rest.push({kind:'fluency',ks:shuffle(known).slice(0,3),strand:'u',est:5});
  const rc=readChapter();if(rc)rest.push({kind:'input',c:rc,strand:'i',est:6});
  const ord=strandOrder();rest.sort((a,b)=>ord.indexOf(a.strand)-ord.indexOf(b.strand));
  items.push(...rest);
  let t=0;items.forEach(it=>{it.fits=t+it.est<=lens.focus;t+=it.est});
  return{lenKey,lens,items,pearl:P,target:targetText(P,items)};
}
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
function auditDueIn(){
  const la=lastAudit(),fs=firstSitDay();
  const base=la?la.t:fs?new Date(fs+'T12:00:00').getTime():null;
  return base==null?null:Math.ceil((base+AUDIT_EVERY-Date.now())/DAY);
}
function auditHold(){const la=lastAudit();return !!(la&&la.pass===false&&!la.lifted&&Date.now()<la.t+7*DAY)}
function liftHold(){const la=lastAudit();if(la){la.lifted=1;la.t2=Date.now();persist()}}
