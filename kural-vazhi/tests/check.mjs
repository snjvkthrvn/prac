// Offline checks of the corpus, practice questions, planner and saved progress.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = name => readFileSync(new URL('../src/' + name, import.meta.url), 'utf8');
const store = new Map();
const localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};
let now = Date.now();
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
}
const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Math, Date: Clock, JSON, localStorage };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.document = { body: { classList: { toggle() {} } }, addEventListener() {}, querySelector() { return null; } };
sandbox.matchMedia = () => ({ matches: false });
vm.createContext(sandbox);
for (const f of ['tamil.js', 'kurals.js', 'kural-data.js', 'core.js', 'method.js', 'sounds.js', 'letters.js', 'library.js', 'kural-page.js', 'player.js', 'sitting.js', 'progress.js'])
  vm.runInContext(src(f).replace('"use strict";', ''), sandbox, { filename: f });
const run = expr => vm.runInContext(expr, sandbox);

let fails = 0;
const eq = (name, got, want) => { const ok = got === want; if (!ok) fails++; console.log(`${ok ? 'ok' : 'FAIL'} ${name}: got ${JSON.stringify(got)}${ok ? '' : ' want ' + JSON.stringify(want)}`); };
const ok = (name, cond, extra = '') => { if (!cond) fails++; console.log(`${cond ? 'ok' : 'FAIL'} ${name} ${extra}`); };

// transliteration: no doubled digraphs, intervocalic ப voiced
ok('spoken அச்சம் has no chch', !run(`spokenWord('அச்சம்')`).includes('chch'), run(`spokenWord('அச்சம்')`));
ok('spoken எழுத்தெல்லாம் has no thth', !run(`spokenWord('எழுத்தெல்லாம்')`).includes('thth'), run(`spokenWord('எழுத்தெல்லாம்')`));
eq('spoken மரபினார் voices ப', run(`spokenWord('மரபினார்')`), 'marabinaar');
eq('spoken படும் keeps initial p', run(`spokenWord('படும்')`).startsWith('p'), true);

// The pinned inputs were hashed on Windows. A checkout with LF should
// verify the same text without changing either original fingerprint.
const corpus = JSON.parse(readFileSync(new URL('../tools/corpus.json', import.meta.url), 'utf8'));
for (const [file, expected] of Object.entries(corpus.sha256)) {
  const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const eol = corpus.hashLineEndings === 'CRLF' ? '\r\n' : '\n';
  const hash = createHash('sha256').update(text.replace(/\r?\n/g, eol)).digest('hex').toUpperCase();
  eq('pinned text of ' + file, hash, expected);
}
// corpus shape
eq('KT rows', run(`KT.split('\\n').length`), 1330);
ok('KT rows all 5 fields', run(`KT.split('\\n').every(r => r.split('|').length === 5)`));

// patterns: no shared forms, no bare யான் in cause
ok('no PATTERNS form in two patterns', run(`{const seen={};let dup='';for(const p of PATTERNS)for(const f of p.forms){if(seen[f])dup=f;seen[f]=p.id}dup}`) === '');
ok("cause forms have no bare யான்", !run(`PBY.cause.forms.includes('யான்')`));
ok("fut forms have no போலும்", !run(`PBY.fut.forms.includes('போலும்')`));

// spaced recall: a failed recall must not promote Heard -> Tested
run(`state = emptyState(); kHeard(1); kReview(1, false);`);
eq('failed recall keeps phase Heard', run(`kp(1)`), 1);

// remote merge must reject poison-pill entries
run(`state = emptyState(); mergeRemote({v:3, kr:{1:{p:99,b:99,d:Infinity,t:Date.now()+1e13}}, wd:{}, done:{}, miss:{}, aud:{}, log:{}});`);
ok('poison kr entry rejected', run(`state.kr[1] === undefined || (state.kr[1].p <= 3 && state.kr[1].b <= 8)`), JSON.stringify(run(`state.kr[1] || null`)));

// sitting plan: every fits item must end inside the focus block
{
  const plan = run(`planSitting('short')`);
  let t = 0, good = true;
  for (const it of plan.items) { if (it.fits && t + it.est > plan.lens.focus) good = false; t += it.est; }
  ok('plan fits ends within focus', good, JSON.stringify(plan.items.map(i => [i.kind, i.est, i.fits])));
}
ok('all sitting lengths rest >= 12 min', run(`Object.values(LENS).every(l => l.rest >= 12)`), JSON.stringify(run(`Object.values(LENS).map(l => l.rest)`)));

// prefs defaults cover every key the code dereferences on first run
for (const k of ['split', 'noListenUntil', 'libPal', 'welcomed', 'v3seen', 'theme'])
  ok(`prefs.${k} declared`, run(`'${k}' in prefs`));

// pronunciation lab: queue shape and spaced sound review
ok('every sound lesson has a study page',run('SOUND_LESSONS.every(l=>soundStudyHTML(l.id).length>0)'));
ok('the first kural is taught foot by foot',run('kuralAt(1).cirs.every(c=>soundStudyHTML("s5").includes(c))'));
ok('each example occurs in its cited kural',run(`[...V_EX.filter(Boolean),...Object.values(C_EX),...TRICKY.flatMap(t=>t.ex)].every(([w,g,n])=>kText(kuralAt(n)).includes(w))`));
ok('all thirty letters have a sound cue',run(`[...VOWELS,...CONS18.map(c=>c+'்')].every(c=>soundExample(c).includes(c))`));
ok('no audio-only exercise without a Tamil voice',run('SOUND_LESSONS.every(l=>!soundExercises(l.id).some(e=>e.audioOnly))'));
run('speech="browser"');
ok('listening questions with a voice',run('soundExercises("s1").some(e=>e.audioOnly)'));
run('prefs.noListenUntil=Date.now()+60000');
ok('temporary quiet mode also applies to the lab',run('!pronQueue().some(e=>e.audioOnly)'));
run('prefs.noListenUntil=0;speech=null');
{
  const q = run(`pronQueue()`);
  ok('lab queue has beats screens', q.some(e => e.t === 'beats'));
  ok('lab queue has record screens', q.some(e => e.t === 'record'));
  ok('lab record screens cover retroflex ladder', q.some(e => e.t === 'record' && e.sid === 'retro'));
  ok('lab beats include a 2-beat long vowel', q.some(e => e.t === 'beats' && e.beats === 2));
}
run(`state = emptyState(); soundReview('retro', false);`);
ok('failed sound rating stays low and due soon', run(`state.snd.retro.b === 0 && state.snd.retro.d <= Date.now() + 11*60e3`));
run(`soundReview('retro', true)`);
eq('immediate practice leaves a sound due for its retry', run('state.snd.retro.b'), 0);
for (let i = 0; i < 2; i++) {
  now = run('state.snd.retro.d');
  run(`soundReview('retro', true)`);
}
ok('passed sound ratings advance the box', run(`state.snd.retro.b === 2`), JSON.stringify(run(`state.snd.retro`)));
ok('lab queue has shadowing screens', run(`pronQueue().some(e => e.t === 'shadow')`));
run(`state = emptyState(); accAdd('length'); accAdd('length');`);
eq('accent log counts tags', run(`state.acc.length.n`), 2);
ok('seers fall back to tokens', run(`kuralAt(1).seers.length === kuralAt(1).cirs.length`));
ok('shadow screen registered in source', src('sitting.js').includes('SCREENS.shadow'));
ok('waveform analysis in source', src('sitting.js').includes('decodeAudioData'));
ok('export/import in source', src('app.js').includes("data-act=\"export\"") || src('app.js').includes('impFile'));

// worked lessons: 24, every new lesson's words cover all 7 feet and match KT
eq('worked lessons count', run(`LESSONS.length`), 24);
for (const n of [7, 34, 131, 666]) {
  ok(`lesson ${n} exists`, run(`!!BY_N[${n}]`));
  ok(`lesson ${n} words cover 7 feet`, run(`new Set(BY_N[${n}].words.flatMap(w => w.cs)).size === 7`));
}
ok('all lessons have 7 feet', run(`LESSONS.every(L => L.cirs.length === 7)`));
// comprehension questions generate for a library kural
ok('meaning question generates', run(`{const e = exKMeaning(kuralAt(500)); e.t === 'pick' && e.opts.length >= 3 && e.opts[e.ans].label.length > 0}`));
ok('chapter question generates', run(`{const e = exKChapter(kuralAt(500)); e.t === 'pick' && e.opts[e.ans] !== undefined}`));
// seer overrides: exactly the token-anomalous kurals, 7 seers each
ok('seer overrides cover anomalies', run(`{const want = [42,60,70,74,143,211,542,689,976,1081]; want.every(n => (SEER_OVERRIDES[n] || []).length === 7)}`));
ok('seers are 7 where overridden', run(`kuralAt(60).seers.length === 7 && kuralAt(42).seers.length === 7`));

// Check actual exercise data, including repeated words and irregular spacing.
for (const tamilOnly of [false, true]) {
  run('prefs.taOnly='+tamilOnly);
  const problem = run(`(()=>{
    for(let n=1;n<=K_N;n++){
      const K=kuralAt(n);
      const exercises=[...pearlQueue({kind:'kural',n}),exKType(K,true)];
      if(K.L)exercises.push(...kuralExercises(K.L));
      for(const e of exercises){
        if(!e)return [n,'empty question'];
        if(e.t==='pick'){
          const labels=e.opts.map(o=>o.label);
          if(labels.length<2||!labels[e.ans]||new Set(labels).size!==labels.length)return [n,e.key,'invalid choices'];
          if(prefs.taOnly&&e.key.startsWith('kq:')&&e.opts.some(o=>o.lang!=='ta'))return [n,e.key,'English options'];
        }
        if(prefs.taOnly&&(e.quote||e.kuralEn||e.cue?.includes('ex-quote')))return [n,e.key,'translation shown'];
        if(e.t==='build'){
          const tiles=e.tiles.slice();
          for(const word of e.answers[0]){
            const i=tiles.indexOf(word);
            if(i===-1)return [n,e.key,'missing tile',word];
            tiles.splice(i,1);
          }
        }
        if(e.t==='typeta'&&simTa(e.answerText,e.answerText)!==1)return [n,'recall mismatch'];
        if(e.key&&!exFromKey(e.key))return [n,e.key,'cannot review'];
      }
    }
    return null;
  })()`);
  eq('all 1,330 kurals generate solvable, reviewable exercises in '+(tamilOnly?'Tamil-only':'bilingual')+' mode',problem,null);
}
run('prefs.taOnly=false');

// Gemini-review regressions
run(`state = emptyState(); kHeard(1); kReview(1, true);`);
eq('initial study reaches Tested (p2)', run(`kStage(1)`), 2);
for (const days of [1, 2, 4, 8]) {
  const due = run('kOf(1).d');
  eq(`spaced recall in ${days} day(s)`, due - now, days * 86400000);
  now = due - 1;
  run('kReview(1, true)');
  eq('early practice keeps the scheduled recall', run('kOf(1).d'), due);
  now = due;
  run('kReview(1, true)');
}
ok('not assimilated after 4 spaced recalls', run(`!kAssim(1) && kp(1) === 3`));
eq('last gap before assimilation is 16 days', run('kOf(1).d') - now, 16 * 86400000);
now = run('kOf(1).d');
run(`kReview(1, true);`);
ok('assimilated after 5 spaced recalls', run(`kAssim(1) && kStage(1) === 4`));
eq('only scheduled recalls count', run('kOf(1).r'), 5);
run('pickPearl({kind:"kural",n:1,c:1})');
eq('an explicit choice can revisit a known kural',run('nextPearl().n'),1);
run('SES={kind:"study",kseen:{},str:{},w:0};applyRun()');
eq('quitting before studying keeps a repeat on the plan',run('nextPearl().n'),1);
run('SES={bad:0,redeemed:0};runMark({m:"pearl",p:state.pick})');
eq('successful practice consumes the choice',run('nextPearl().id'),'s1');
run('skipStage(1,true);runMark({m:"pearl",p:{kind:"sound",id:"s2"}});skipStage(1,false)');
ok('undoing a skip keeps lessons actually studied',run('!nodeDone("s1")&&nodeDone("s2")&&!state.done.s2.skip'));
run(`SES={kind:"sitting",focusStart:Date.now()-1000,focusEnd:Date.now()+1000,plan:{lens:{focus:15}},
  queue:[{t:"mark",m:"pearl",p:{kind:"sound",id:"s1"}},{t:"mark",m:"teach"}],i:0,bad:0,redeemed:0,timeUp:true};
  sitHook()`);
ok('a last answer on the timer boundary earns completion',run('nodeDone("s1") && SES.i===1'));

// A missed due question must come back in the same review, before results
// are saved. An immediate retry isn't a successful unaided recall.
now = run('kOf(1).d');
run(`{
  const q = reviewQueue({ks:[1], ws:[]});
  SES = {kind:'study', queue:[...q,{t:'summary'}], i:0, doneN:0, total:2, ok:0, bad:0, missed:[],
    kseen:{}, kmap:{}, redeemed:0, str:{i:0,l:0,o:0,u:0}};
  record(q[0],false);
}`);
ok('short review retries before summary', run('SES.queue[1].retry && SES.queue[2].t==="summary"'));
run('SES.i++; record(SES.queue[1], true); applyRun()');
eq('retry schedules a short follow-up', run('kOf(1).d') - now, 600000);
eq('corrected recall does not count twice', run('kOf(1).r'), 5);
run(`state = emptyState();
  SES = {kind:'study', kseen:{66:true}, pendingPearl:{kind:'worked', n:66}, str:{i:0,l:0,o:0,u:0}};
  kHeard(66); applyRun()`);
eq('an unfinished lesson stays Heard', run('kp(66)'), 1);
run(`state = emptyState(); SES = {kind:'study', kseen:{}, str:{i:0,l:0,o:0,u:0}}; accrueStart({strand:'l'})`);
now += 90000;
run('accrueStop(); accrueStart({t:"rest"})');
now += 12 * 60000;
run('applyRun(); applyRun()');
eq('rest is excluded from study time', run('logOn(dayKey()).f'), 90);
eq('closing the summary applies study time once', run('logOn(dayKey()).l'), 90);
run(`state = emptyState();
  kReview(1,true); soundReview('retro',false);
  wdAdd('கல்','learn',391);
  wdAdd('அகர','',1);
  state.wd['w:அகர'].d=Date.now()+1000`);
eq('review forecast skips unglossed words', run('nextDueAt()') - now, 20*60000);
eq('sounds have their own due time', run('nextDueAt(true)') - now, 10*60000);
run("wdRemove('w:கல்')");
eq('review forecast skips removed words', run('nextDueAt()') - now, 86400000);
eq('WORKED covers all lessons', run(`WORKED.length`), 24);
ok('S2_SEQ includes new lessons', run(`[7, 34, 131, 666].every(n => WORKED.includes(n))`));
run(`state = emptyState(); mergeRemote({v:3, acc:{length:{n:2, t:Date.now()}}});`);
eq('remote acc merged', run(`state.acc.length.n`), 2);
ok('Tamil length error scores below 1', run(`simTa('குற்றம்', 'கூற்றம்') < 1`), String(run(`simTa('குற்றம்', 'கூற்றம்')`)));
eq('Tamil exact recall scores 1', run(`simTa('கற்க கசடற', 'கற்க கசடற')`), 1);
ok('romanized recall still passes', run(`simTa('karka kasadara', 'கற்க கசடற') >= 0.85`), String(run(`simTa('karka kasadara', 'கற்க கசடற')`)));
eq('foot-final ச reads ch', run(`spokenWord('தன்மகனைச்')`), 'thanmaganaich');
eq('foot-final ங் reads ng', run(`spokenWord('சாலுங்')`), 'saalung');
ok('markEn does not corrupt entities', !run(`markEn('The "Primal Deity"', 'god qu')`).includes('&<mark>'));
ok('markEn marks whole words once', run(`markEn('earthly plain', 'earth ma')`).includes('<mark>earthly</mark>'));
eq('Tamil numerals find the same verse as decimal digits', run("libSearch('௩௯௧').ks[0]"), 391);
eq('romanized chapter title', run("libSearch('kalvi').chs[0]"), 40);
eq('exact reading ranks above a similar sound', run("libSearch('karka').ks[0]"), 391);
ok('decomposed Tamil input matches composed text', run(`libSearch("பொருள்".normalize("NFD")).ks.length>0 &&
  libSearch("பொருள்".normalize("NFD")).ks.join()===libSearch("பொருள்").ks.join()`));
run(`state=emptyState(); kHeard(391); kReview(1,true);
  mergeRemote({v:3,saved:{391:{t:Date.now(),on:true},1:{t:Date.now(),on:true}}})`);
eq('bookmarks intersect the selected phase', run("libraryMatches('', '1', true).ks.join()"), '391');
eq('a bookmarked verse retains its phase', run('kStage(1)'), 2);
eq('bookmarks included in sync', run('bodyOf().saved[1].on'), true);
run(`mergeRemote({v:3,saved:{1:{t:Date.now()+1,on:false}}});mergeRemote({v:3,saved:{1:{t:Date.now(),on:true}}})`);
eq('older sync cannot revive a removed bookmark', run('savedCount()'), 1);
run(`wdAdd('கல்','learn',391); markNode('s1',true); logAdd({n:1,f:300,l:300});
  pickPearl({kind:'pattern',id:'p1'}); setGaps([{kind:'worked',id:'k1',n:1}]);
  state.aud.a1={t:Date.now(),pass:true,recall:91,cov:98.7};
  state.snd.retro={t:Date.now(),d:Date.now()+DAY,b:1};
  const exported=backupJSON(),original=JSON.stringify(state)`);
ok('complete progress survives a backup round trip', run('JSON.stringify(readBackup(exported))===original'));
eq('old untagged v3 backups still work', run(`readBackup(original).kr[391].p`), 1);
ok('backups predating bookmarks still work', run(`(()=>{
  const {replacedAt,saved,...old}=state;return readBackup(JSON.stringify(old)).kr[391].p===1;
})()`));
ok('previous v2 progress migrates', run(`readBackup(JSON.stringify({v:2,kr:{1:{s:1}},words:{},done:{},miss:{},xp:{},ach:{}})).kr[1].p===1`));
for (const [why, json] of [
  ['an unrelated file', '{}'], ['a partial sync record', '{"v":3,"kr":{}}'],
  ['a different app', 'JSON.stringify({...state,app:"other"})'],
  ['missing deck in a tagged backup', 'JSON.stringify({...state,app:"kural-vazhi",wd:null})'],
  ['missing bookmarks in a tagged backup', 'JSON.stringify({...state,app:"kural-vazhi",saved:null})'],
  ['a future schema', 'JSON.stringify({...state,v:4})'],
  ['unknown verse', 'JSON.stringify({...state,kr:{1331:{p:1}}})'],
  ['malformed word', 'JSON.stringify({...state,wd:{"w:x":{ta:56}}})'],
  ['non-map log', 'JSON.stringify({...state,log:[]})'],
  ['invalid study target', 'JSON.stringify({...state,pick:{t:1,kind:"sound",id:"not-a-lesson"}})'],
  ['invalid chapter', 'JSON.stringify({...state,anc:{t:1,c:500}})'],
  ['invalid audit result', 'JSON.stringify({...state,aud:{a:{t:1,pass:false,recall:"error"}}})'],
  ['invalid log key', 'JSON.stringify({...state,log:{"2026-11-01":{"constructor":{n:1}}}})'],
]) eq('reject ' + why, run('readBackup(' + (json.startsWith('{') ? JSON.stringify(json) : json) + ')'), null);
ok('validation does not touch live progress', run('JSON.stringify(state)===original'));
eq('reject a partial remote replacement',run('mergeRemote({v:3,replacedAt:Date.now(),kr:{}})'),null);
ok('a partial replacement cannot clear the deck',run('JSON.stringify(state)===original'));
run('localStorage.setItem(LS,JSON.stringify({v:3}));loadProgress();saveLocal()');
ok('unreadable local progress is left untouched',run('unreadable && localStorage.getItem(LS)===JSON.stringify({v:3})'));
run('unreadable=false;localStorage.setItem(LS,original);loadProgress()');
run('const writeOk = localStorage.setItem;localStorage.setItem=()=>{throw Error("quota")}');
eq('failed save cancels replacement',run('replaceProgress(emptyState())'),false);
ok('failed save retains current progress',run('JSON.stringify(state)===original'));
run('localStorage.setItem=writeOk;replaceProgress(emptyState());mergeRemote(JSON.parse(original))');
eq('an old device cannot undo a reset', run('savedCount()+kKnown().length+wdLive().length+logOn(dayKey()).n'), 0);
run('const resetSnapshot=bodyOf();replaceProgress(readBackup(exported));mergeRemote(resetSnapshot)');
eq('a later restore survives merging an older reset', run('logOn(dayKey()).f'), 300);
run('const restored=bodyOf();state=emptyState();mergeRemote(restored)');
eq('a newer replacement reaches a second device', run('savedCount()'), 1);
run('let remoteWrites=0;remote={get:async()=>{throw Error("offline")},set:async()=>remoteWrites++}');
await run('flushRemote()');
eq('no blind write after failed sync read', run('remoteWrites'), 0);
run('remote=null');
run(`state=emptyState();writeProgress(state);
  localStorage.setItem(LS,JSON.stringify({...state,saved:{391:{t:Date.now(),on:true}}}));
  markNode('s1',true)`);
ok('a write before the storage event keeps other tab changes',
  run('nodeDone("s1") && isSaved(391) && JSON.parse(localStorage.getItem(LS)).saved[391].on'));
run('localStorage.setItem(LS,JSON.stringify({v:3,kr:{}}));markNode("s2",true)');
ok('a damaged snapshot between writes stays available for recovery',
  run('unreadable && !JSON.parse(localStorage.getItem(LS)).done'));
run('unreadable=false;writeProgress(emptyState())');
run(`state = emptyState(); SES = {kind:'lab', smap:{retro:[true, true, false]}, kseen:{}, str:{i:0, l:0, o:0, u:0}, start:Date.now(), queue:[], i:0}; applyRun();`);
eq('one lab run advances a sound one box', run(`state.snd.retro.b`), 1);
{
  const css = readFileSync(new URL('../src/fonts.css', import.meta.url), 'utf8');
  const blobs = [...css.matchAll(/base64,([A-Za-z0-9+/=]+)/g)].map(m => m[1]);
  ok('no duplicate font blobs', new Set(blobs).size === blobs.length, `${blobs.length} faces`);
  ok('fonts.css under 500 KB', blobs.join('').length < 500 * 1024, `${Math.round(blobs.join('').length / 1024)} KB of base64`);
}

// static gates (source-level, where the behaviour is a one-line guard)
ok('ask() gated on aiOn', /function ask\(q\)\{[^}]*aiOn\(\)/.test(src('kural-page.js')));
ok('audit dictation suppressed', /const dictBtn=[^;]*audit/.test(src('sitting.js')));
ok('shell has viewport', src('shell.html').includes('name="viewport"'));
ok('audit pass uses coverage', /pass\s*=\s*[^;]*cov/.test(src('sitting.js')) || src('sitting.js').includes('cov>='));

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
