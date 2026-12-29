// Focused regression & corpus checks for Tirumantira Vazhi.
// Run: node tests/check.mjs (from tirumantira-vazhi/)
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = name => readFileSync(new URL('../src/' + name, import.meta.url), 'utf8');
const rawBytes = rel => readFileSync(new URL('../' + rel, import.meta.url));
const store = new Map();
const localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
  key: i => [...store.keys()][i] ?? null,
  get length() { return store.size; },
};
let now = Date.now();
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
}
const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Math, Date: Clock, JSON, Int16Array, Map, Set, localStorage };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.document = { body: { classList: { toggle() {}, remove() {}, add() {} } }, documentElement: { dataset: {} }, addEventListener() {}, querySelector() { return null; } };
sandbox.matchMedia = () => ({ matches: false });
vm.createContext(sandbox);
for (const f of ['tamil.js', 'mantiram-data.js', 'mantirams.js', 'core.js', 'method.js', 'sounds.js', 'letters.js', 'library.js', 'mantiram-page.js', 'player.js', 'sitting.js', 'progress.js'])
  vm.runInContext(src(f).replace('"use strict";', ''), sandbox, { filename: f });
const run = expr => vm.runInContext(expr, sandbox);

let fails = 0;
const eq = (name, got, want) => { const ok = got === want; if (!ok) fails++; console.log(`${ok ? 'ok' : 'FAIL'} ${name}: got ${JSON.stringify(got)}${ok ? '' : ' want ' + JSON.stringify(want)}`); };
const ok = (name, cond, extra = '') => { if (!cond) fails++; console.log(`${cond ? 'ok' : 'FAIL'} ${name} ${extra}`); };

// isolated namespace from kural-vazhi
eq('isolated localStorage key', run(`LS`), 'tirumantira-vazhi:v1');
eq('isolated attempt prefix', run(`ATT_LS`), 'tirumantira-vazhi:att:');
eq('isolated breakdown prefix', run(`BRK_LS`), 'tirumantira-vazhi:brk:');

// corpus hashes match tools/corpus.json
{
  const corpus = JSON.parse(rawBytes('tools/corpus.json').toString('utf8'));
  const hData = createHash('sha256').update(rawBytes('src/mantiram-data.js')).digest('hex').toUpperCase();
  const hWorked = createHash('sha256').update(rawBytes('src/mantirams.js')).digest('hex').toUpperCase();
  eq('corpus.json mantiram-data.js sha256', hData, corpus.sha256['src/mantiram-data.js']);
  eq('corpus.json mantirams.js sha256', hWorked, corpus.sha256['src/mantirams.js']);
}

// corpus shape: 3,047 four-line mantirams, 10 books (Payiram + 9 Tantirams), 230 contiguous sections
eq('MT rows', run(`MT.split('\\n').length`), 3047);
ok('MT rows all 4 lines', run(`MT.split('\\n').every(r => r.split('|').length === 4 && r.split('|').every(l => l.trim().length > 0))`));
eq('MTAN books count', run(`MTAN.length`), 10);
eq('MCH sections count', run(`MCH.length`), 230);
ok('MCH contiguous 1..3047', run(`MCH[0][4] === 1 && MCH[229][5] === 3047 && MCH.every((c, i) => c[4] <= c[5] && (i === 0 || c[4] === MCH[i-1][5] + 1))`));

// transliteration & sound scoring
ok('spoken அச்சம் has no chch', !run(`spokenWord('அச்சம்')`).includes('chch'));
eq('Tamil exact recall scores 1', run(`simTa('அன்பே சிவம்', 'அன்பே சிவம்')`), 1);
ok('romanized recall passes', run(`simTa('anbe sivam irandu enbar arivilaar', 'அன்பு சிவம் இரண்டு என்பர் அறிவிலார்') >= 0.84`));

// 24 worked lessons across all 10 books (0..9), full foot coverage, matching MT, and 3-layer Siddha notes
eq('worked lessons count', run(`LESSONS.length`), 24);
eq('WORKED covers all 24 lessons', run(`WORKED.length`), 24);
eq('worked lessons span all 10 books (Payiram + Tantirams 1-9)', run(`new Set(LESSONS.map(L => TAN_OF(L.n).i)).size`), 10);
ok('all worked lessons have 4 lines', run(`LESSONS.every(L => L.lines.length === 4)`));
ok('all worked lessons match MT text', run(`{const rows=MT.split('\\n'); LESSONS.every(L => L.lines.map(l => l.map(clean).join(' ')).join('|') === rows[L.n-1])}`));
ok('all worked lessons cover every foot', run(`LESSONS.every(L => new Set(L.words.flatMap(w => w.cs)).size === L.cirs.length)`));
ok('all worked lessons have 3-layer siddha notes', run(`LESSONS.every(L => L.siddha && L.siddha.t && L.siddha.claim && L.siddha.obs && L.siddha.bound)`));

// 20 patterns: disjoint forms, corpus counts > 0, and every example foot exists in its cited mantiram
eq('PATTERNS count', run(`PATTERNS.length`), 20);
ok('no PATTERNS form in two patterns', run(`{const seen={};let dup='';for(const p of PATTERNS)for(const f of p.forms){if(seen[f])dup=f;seen[f]=p.id}dup}`) === '');
ok('all PATTERNS have corpus hits > 0', run(`PATTERNS.every(p => patternCount(p.id) > 0)`));
ok('all PATTERNS examples occur in cited mantiram', run(`PATTERNS.every(p => p.ex.every(([w, n]) => kuralAt(n).cirs.map(foot).includes(w)))`));
ok('all sound V_EX/C_EX/TRICKY words occur in cited mantiram', run(`
  [...V_EX.filter(Boolean), ...Object.values(C_EX), ...TRICKY.flatMap(t => t.ex)]
    .every(([w, , n]) => kuralAt(n).cirs.map(foot).includes(w))
`));

// exercises work for worked mantirams, unglossed mantirams, 1-verse sections (#250), and 100-verse sections (#1200)
for (const n of [1, 250, 270, 1200, 2290, 3047]) {
  ok(`exKWhich(${n}) valid`, run(`{const e=exKWhich(kuralAt(${n})); e.opts.length===4 && e.ans>=0}`));
  ok(`exKComplete(${n}) valid`, run(`{const e=exKComplete(kuralAt(${n})); e.opts.length===4 && e.ans>=0}`));
  ok(`exKMeaning(${n}) valid`, run(`{const e=exKMeaning(kuralAt(${n})); e.opts.length>=3 && e.ans>=0}`));
  ok(`exKChapter(${n}) valid`, run(`{const e=exKChapter(kuralAt(${n})); e.opts.length===4 && e.ans>=0}`));
  ok(`exKOrder(${n}, false) line order valid`, run(`{const e=exKOrder(kuralAt(${n}), false); e.tiles.length>=5 && e.answers[0].length===kuralAt(${n}).lines[3].length}`));
  ok(`exKOrder(${n}, true) 4-line stanza order valid`, run(`{const e=exKOrder(kuralAt(${n}), true); e.wideTiles===true && e.tiles.length===4 && e.answers[0].length===4}`));
  ok(`exKType(${n}, true) audit cue non-empty`, run(`{const e=exKType(kuralAt(${n}), true); e.cue.length>20 && e.accept.length===1}`));
}

// packetized reading caps 100-verse section to 10 mantirams
ok('readPacket caps 100-verse section to 10', run(`readPacket(87).length === 10`));
ok('readPacket keeps 4-verse section whole', run(`readPacket(59).length === 4`));

// search & user-saved reading integration
ok('Tamil search finds Anbe Sivam (#270)', run(`libSearch('அன்பே சிவம்').ks.includes(270)`));
ok('Romanized search finds Ondre Kulamum (#2104)', run(`libSearch('ondre kulamum').ks.includes(2104)`));
run(`saveAttempt(500, 'Unique custom contemplation gloss for verse five hundred');`);
ok('Search indexes learner reading', run(`libSearch('contemplation gloss').ks.includes(500)`));

// spaced recall lifecycle & remote poison-pill guard
run(`state = emptyState(); kHeard(270); kReview(270, false);`);
eq('failed recall keeps phase Heard', run(`kp(270)`), 1);
run(`kReview(270, true);`);
eq('initial study reaches Tested (p2)', run(`kStage(270)`), 2);
for (const days of [1, 2, 4, 8]) {
  const due = run('kOf(270).d');
  eq(`spaced recall in ${days} day(s)`, due - now, days * 86400000);
  now = due - 1;
  run('for(let i=0;i<5;i++)kReview(270, true)');
  eq('early practice keeps the scheduled recall', run('kOf(270).d'), due);
  now = due;
  run('kReview(270, true)');
}
ok('not assimilated after 4 spaced recalls', run(`!kAssim(270) && kp(270) === 3`));
eq('last gap before assimilation is 16 days', run('kOf(270).d') - now, 16 * 86400000);
now = run('kOf(270).d');
run(`kReview(270, true);`);
ok('assimilated after 5 spaced recalls', run(`kAssim(270) && kStage(270) === 4`));
eq('only scheduled recalls count', run('kOf(270).r'), 5);

// A missed due question must come back in the same review, before results
// are saved. An immediate retry isn't a successful unaided recall.
now = run('kOf(270).d');
run(`{
  const q = reviewQueue({ks:[270], ws:[]});
  SES = {kind:'study', queue:[...q,{t:'summary'}], i:0, doneN:0, total:2, ok:0, bad:0, missed:[], start:Date.now(),
    kseen:{}, kmap:{}, redeemed:0, str:{i:0,l:0,o:0,u:0}};
  record(q[0],false);
}`);
ok('short review retries before summary', run('SES.queue[1].retry && SES.queue[2].t==="summary"'));
run('SES.i++; record(SES.queue[1], true); applyRun(); SES=null');
eq('a corrected miss schedules a short follow-up', run('kOf(270).d') - now, 600000);
eq('a corrected miss does not count as a recall', run('kOf(270).r'), 5);

// lesson credit: leaving early earns none, finishing does, even as time runs out
run(`state = emptyState(); kHeard(66);
  SES = {kind:'study', kseen:{66:true}, pendingPearl:{kind:'kural', n:66}, start:Date.now(), str:{i:0,l:0,o:0,u:0}}; applyRun()`);
eq('an unfinished lesson stays Heard', run('kp(66)'), 1);
run(`SES = {kind:'study', kseen:{66:true}, pendingPearl:{kind:'kural', n:67}, start:Date.now(), str:{i:0,l:0,o:0,u:0}}; applyRun()`);
eq('leaving a later lesson keeps credit for the finished one', run('kp(66)'), 2);
run(`SES = {kind:'sitting', focusStart:Date.now()-1000, focusEnd:Date.now()+1000, plan:{lens:{focus:15}}, bad:0, redeemed:0,
  queue:[{t:'mark',m:'pearl',p:{kind:'sound',id:'s1'}},{t:'mark',m:'teach'}], i:0, pendingPearl:{kind:'sound',id:'s1'}, timeUp:true}; sitHook()`);
ok('a last answer as time runs out finishes the lesson', run(`nodeDone('s1') && SES.i===1 && !SES.pendingPearl`));
run(`SES = {bad:3, redeemed:2, priorMisses:1}; runMark({m:'pearl', p:{kind:'sound',id:'s2'}}); SES = null`);
ok('a miss before the lesson does not fail it', run(`nodeDone('s2')`));

// sounds follow the same rule: practice before the due time doesn't advance them
run(`state = emptyState(); soundReview('retro', false); soundReview('retro', true)`);
eq('immediate practice leaves a sound due for its retry', run('state.snd.retro.b'), 0);
now = run('state.snd.retro.d');
run(`soundReview('retro', true); soundReview('retro', true)`);
eq('a due sound advances one box', run('state.snd.retro.b'), 1);
run(`state = emptyState(); mergeRemote({v:3, kr:{1:{p:99,b:99,d:Infinity,t:Date.now()+1e13}}, wd:{}, done:{}, miss:{}, aud:{}, log:{}});`);
ok('poison kr entry rejected', run(`state.kr[1] === undefined`));

// backups: everything survives a round trip, and nothing else is accepted
run(`state = emptyState(); kReview(270,true); kHeard(3047); wdAdd('கல்','learn',270); wdAdd('சிவம்','',270);
  state.wd['p:min']={ta:PBY.min.form,g:PBY.min.gist,pat:'min',b:0,d:Date.now()+DAY,t:Date.now()};
  markNode('s1',true); logAdd({n:1,f:300,l:300,w:2}); setAnchor(kuralAt(500).ch);
  pickPearl({kind:'kural',n:500,c:kuralAt(500).ch}); setGaps([{kind:'worked',id:'k270',n:270},{kind:'pattern',id:'p1'}]);
  state.aud.a1={t:Date.now(),pass:true,recall:91,cov:98.7}; soundReview('retro',true); accAdd('length');
  noteMiss('kq:c:270',false); noteMiss('pt:min:0',false); noteMiss('sd:v:1',false);
  const exported=backupJSON(),original=JSON.stringify(state)`);
ok('complete progress survives a backup round trip', run('JSON.stringify(readBackup(exported))===original'));
ok('backups made before this version still work', run(`(()=>{const {replacedAt,...old}=state;return readBackup(JSON.stringify(old)).kr[270].p===2})()`));
ok('every worked and library pearl is a valid lesson', run(`S2_SEQ.every(validLesson) && [1,250,1200,3047].every(n=>validLesson({kind:'kural',n,c:kuralAt(n).ch}))`));
ok('every sound in the lab can be saved', run(`pronQueue().every(e=>!e.sid||validProgressRow('snd',e.sid,{b:0,d:1,t:1}))`));
for (const [why, json] of [
  ['an unrelated file', '"{}"'], ['a partial record', `'{"v":3,"kr":{}}'`],
  ['a Kural Vazhi backup', 'JSON.stringify({...state,app:"kural-vazhi"})'],
  ['a missing deck', 'JSON.stringify({...state,wd:null})'],
  ['a future schema', 'JSON.stringify({...state,v:4})'],
  ['an unknown mantiram', 'JSON.stringify({...state,kr:{3048:{p:1}}})'],
  ['a pattern from another course', 'JSON.stringify({...state,wd:{"p:cause":{ta:"x",g:"y",pat:"cause"}}})'],
  ['a malformed word', 'JSON.stringify({...state,wd:{"w:x":{ta:56}}})'],
  ['a mantiram filed under the wrong section', 'JSON.stringify({...state,pick:{t:1,kind:"kural",n:500,c:1}})'],
  ['an invalid section', 'JSON.stringify({...state,anc:{t:1,c:500}})'],
  ['a negative time', 'JSON.stringify({...state,log:{"2026-11-01":{d1:{f:-5}}}})'],
]) eq('reject ' + why, run(`readBackup(${json})`), null);
ok('validation does not touch live progress', run('JSON.stringify(state)===original'));
run(`logAdd({f:-5000,l:-5000})`);
ok('a clock change cannot log negative time', run('logOn(dayKey()).f===300 && validProgress(state)'));

// storage: damaged data and failed writes never destroy what was there
run('localStorage.setItem(LS,JSON.stringify({v:3}));loadProgress();persist()');
ok('unreadable progress is left untouched', run('unreadable && localStorage.getItem(LS)===JSON.stringify({v:3})'));
run('unreadable=false;localStorage.setItem(LS,original);loadProgress()');
ok('saved progress loads', run('!unreadable && !firstRun && JSON.stringify(state)===original'));
run('const writeOk=localStorage.setItem;localStorage.setItem=()=>{throw Error("quota")}');
eq('failed save cancels a replacement', run('replaceProgress(emptyState())'), false);
ok('failed save retains current progress', run('JSON.stringify(state)===original'));
run('localStorage.setItem=writeOk');

// reset and restore win over older copies
run('replaceProgress(emptyState());mergeRemote(JSON.parse(original))');
eq('an old copy cannot undo a reset', run('Object.keys(state.kr).length+wdLive().length+logOn(dayKey()).n'), 0);
eq('a partial replacement is rejected', run('mergeRemote({v:3,replacedAt:Date.now()+5000,kr:{}})'), null);
run('const resetCopy=bodyOf();replaceProgress(readBackup(exported));mergeRemote(resetCopy)');
eq('a later restore survives an older reset', run('logOn(dayKey()).f'), 300);
run('const restoredCopy=bodyOf();state=emptyState();mergeRemote(restoredCopy)');
eq('a newer replacement reaches a second device', run('kp(270)'), 2);
run('let remoteWrites=0;remote={get:async()=>{throw Error("offline")},set:async()=>remoteWrites++}');
await run('flushRemote()');
eq('no blind write after a failed sync read', run('remoteWrites'), 0);
run('remote=null');

// two tabs: another tab's work is merged before this one saves
run(`state=emptyState();writeProgress(state);
  localStorage.setItem(LS,JSON.stringify({...state,kr:{5:{p:2,b:0,d:1,t:Date.now()}}}));
  markNode('s1',true)`);
ok("saving keeps another tab's changes", run('nodeDone("s1") && kp(5)===2 && JSON.parse(localStorage.getItem(LS)).kr[5].p===2'));
run('localStorage.setItem(LS,JSON.stringify({v:3,kr:{}}));markNode("s2",true)');
ok('data damaged between saves stays available for recovery', run('unreadable && !JSON.parse(localStorage.getItem(LS)).done'));
run('unreadable=false;localStorage.removeItem(LS);state=emptyState();loadProgress()');
ok('a new learner is a first run', run('firstRun'));
run('loadProgress()');
ok('reopening before studying is still a first run', run('firstRun'));

// sitting planner & pronunciation lab
{
  const plan = run(`planSitting('short')`);
  let t = 0, good = true;
  for (const it of plan.items) { if (it.fits && t + it.est > plan.lens.focus) good = false; t += it.est; }
  ok('plan fits ends within focus', good);
}
ok('all sitting lengths rest >= 12 min', run(`Object.values(LENS).every(l => l.rest >= 12)`));
run(`try{canListen=()=>false}catch(e){}`);
ok('lab queue has beats, record, shadow screens', run(`{const q=pronQueue(); ['beats','record','shadow'].every(t=>q.some(e=>e.t===t))}`));

// self-hosted fonts & static guards
{
  const css = src('fonts.css');
  const blobs = [...css.matchAll(/base64,([A-Za-z0-9+/=]+)/g)].map(m => m[1]);
  ok('no duplicate font blobs', new Set(blobs).size === blobs.length, `${blobs.length} faces`);
  ok('fonts.css under 500 KB', blobs.join('').length < 500 * 1024);
}
ok('ask() gated on aiOn', /function ask\(q\)\{[^}]*aiOn\(\)/.test(src('mantiram-page.js')));
ok('audit dictation suppressed', /const dictBtn=[^;]*audit/.test(src('sitting.js')));
ok('shell has viewport', src('shell.html').includes('name="viewport"'));

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
