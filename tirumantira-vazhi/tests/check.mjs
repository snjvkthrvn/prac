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
const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Math, Date, JSON, Int16Array, Map, Set, localStorage };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.document = { body: { classList: { toggle() {}, remove() {}, add() {} } }, documentElement: { dataset: {} }, addEventListener() {} };
sandbox.matchMedia = () => ({ matches: false });
vm.createContext(sandbox);
for (const f of ['tamil.js', 'mantiram-data.js', 'mantirams.js', 'core.js', 'method.js', 'sounds.js', 'letters.js', 'library.js', 'mantiram-page.js', 'player.js', 'sitting.js'])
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
run(`kReview(270, true); kReview(270, true); kReview(270, true); kReview(270, true);`);
ok('not assimilated after 4 spaced recalls', run(`!kAssim(270) && kp(270) === 3`));
run(`kReview(270, true);`);
ok('assimilated after 5 spaced recalls', run(`kAssim(270) && kStage(270) === 4`));
run(`state = emptyState(); mergeRemote({v:3, kr:{1:{p:99,b:99,d:Infinity,t:Date.now()+1e13}}, wd:{}, done:{}, miss:{}, aud:{}, log:{}});`);
ok('poison kr entry rejected', run(`state.kr[1] === undefined`));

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
