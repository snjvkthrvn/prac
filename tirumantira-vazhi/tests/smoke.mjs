// Live browser smoke test for Tirumantira Vazhi: loads built index.html in headless Chrome (CDP),
// checks Sit page, navigates to Mantiram library & worked lesson #2290 (3-layer Siddha notes),
// runs search for அன்பே (#270), opens Pronunciation Lab, and records from fake microphone.
// Then checks restore, reset, damaged storage and two tabs open at once.
// Run: node tests/smoke.mjs (after python build.py)
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333 + Math.floor(Math.random() * 500);
const url = new URL('../index.html', import.meta.url).href;
const dir = mkdtempSync(join(tmpdir(), 'tmv-smoke-'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`,
  '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'],
  { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, pageErrors = [];
const ok = (name, cond, extra = '') => { if (!cond) fails++; console.log(`${cond ? 'ok' : 'FAIL'} ${name} ${extra}`); };

async function target() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find(t => t.type === 'page');
      if (page) return page;
    } catch (e) {}
    await sleep(250);
  }
  throw new Error('Chrome debugging target never appeared');
}

try {
  const page = await target();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params?.exceptionDetails?.text || 'exception');
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}, sessionId) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const evaluate = async (expr, sessionId) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text + ' ' + (r.result.exceptionDetails.exception?.description || ''));
    return r.result?.result?.value;
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url });
  await sleep(3000);

  ok('page has Tirumantira Vazhi title', await evaluate(`document.title === 'Tirumantira Vazhi'`));
  ok('Sit page shows sitting plan', await evaluate(`document.querySelector('#app').innerText.includes('sitting')`));
  ok('fonts are self-hosted (no external font links)', await evaluate(`![...document.querySelectorAll('link')].some(l => /fonts\\.googleapis|fonts\\.gstatic/.test(l.href))`));

  // Navigate to #mantiram library tab and test search
  await evaluate(`location.hash = '#mantiram'`);
  await sleep(400);
  ok('Mantiram library renders 3,047 mantirams header', await evaluate(`document.querySelector('#app').innerText.includes('3,047 mantirams')`));
  ok('10 book buttons (Payiram + 9 Tantirams) rendered', await evaluate(`document.querySelectorAll('[data-pal]').length === 10`));

  // Navigate to worked lesson #2290 (wood & elephant)
  await evaluate(`location.hash = '#m2290'`);
  await sleep(400);
  ok('Worked lesson #2290 renders 4 lines and 3-layer Siddha lens', await evaluate(`
    document.querySelectorAll('.leaf .k-line').length === 4 &&
    document.querySelectorAll('.siddha-sec .layer').length === 3
  `));

  // Return to #sit and open Pronunciation Lab + record fake mic
  await evaluate(`location.hash = '#sit'`);
  await sleep(300);
  ok('Lab button present', await evaluate(`!!document.querySelector('[data-act="lab"]')`));
  await evaluate(`document.querySelector('[data-act="lab"]').click()`);
  await sleep(600);
  ok('player opened for lab', await evaluate(`!!document.querySelector('#player:not([hidden])')`));
  const playerText = await evaluate(`document.querySelector('#player').innerText`);
  ok('lab shows pronunciation screen', /Pronunciation|How many beats|Say it/.test(playerText));
  const rec = await evaluate(`(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream); const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    const done = new Promise(r => rec.onstop = r);
    rec.start(); await new Promise(r => setTimeout(r, 300)); rec.stop(); await done;
    stream.getTracks().forEach(t => t.stop());
    return chunks.reduce((a, c) => a + c.size, 0);
  })()`);
  ok('fake microphone records audio bytes', rec > 0, `bytes=${rec}`);

  // Lessons that hold back meanings must open once the learner has guessed
  const stuck = await evaluate(`(() => {
    const bad=[];
    for(const n of WORKED.filter(n=>fadeOf(n)!=='full')){
      startRun({kind:'study',queue:[{t:'study',L:BY_N[n],fade:fadeOf(n),strand:'l'},{t:'summary'}]});
      const button=()=>document.querySelector('#player [data-pl=wopen]'),held=button().disabled;
      const guess=document.querySelector('#player .wk-guess');
      guess.value='water';guess.dispatchEvent(new Event('input',{bubbles:true}));
      button().click();
      if(!held||!document.querySelector('#player [data-pl=continue]'))bad.push(n);
      closePlayer(true);
    }
    return bad.join();
  })()`);
  ok('all 18 faded lessons continue after a guess', stuck === '', stuck);

  // Lesson credit, through the real controls: leave after one right answer, then finish
  const study = leaveAfter => evaluate(`(() => {
    const press=name=>document.querySelector('#player [data-pl='+name+']:not([disabled])').click();
    let answered=0;
    startQuick({kind:'kural',n:600});
    for(let steps=0;SES&&steps<100;steps++){
      const e=SES.queue[SES.i];
      if(answered===${leaveAfter}&&SES.phase!=='fb'){press('quit');press('leave');break}
      if(SES.phase==='fb')press('continue');
      else if(e.t==='pick'){document.querySelector('#player [data-pl=opt][data-i="'+e.ans+'"]').click();press('check');answered++}
      else if(e.t==='build'){
        for(const token of e.answers[0])document.querySelector('#player [data-pl=tile][data-i="'+e.tiles.findIndex((x,j)=>x===token&&!SES.built.includes(j))+'"]').click();
        press('check');answered++;
      }else if(e.t==='attempt'&&!e.open)press('alook');
      else if(e.t==='summary')press('close');
      else press('continue');
    }
    return PHASE[kStage(600)]+(SES?' (stuck)':'');
  })()`);
  const left = await study(1), finished = await study(null);
  ok('leaving after one right answer leaves a mantiram Heard', left === 'Heard', left);
  ok('finishing the lesson makes it Tested', finished === 'Tested', finished);

  // Restore: another app's backup is refused; the right one waits for confirmation
  const until = async (expr, session) => { for (let i = 0; i < 60; i++) { if (await evaluate(expr, session)) return true; await sleep(50); } return false; };
  const reload = async hash => {
    await send('Page.navigate', { url: 'about:blank' });
    await send('Page.navigate', { url: url + hash });
    await until(`location.hash==='${hash}' && document.readyState==='complete' && !!document.querySelector('#app h1')`);
  };
  const choose = (name, text) => evaluate(`{
    const transfer=new DataTransfer();transfer.items.add(new File([${JSON.stringify(text)}],${JSON.stringify(name)},{type:'application/json'}));
    const input=document.querySelector('#impFile');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}))}`);
  await reload('#record');
  await evaluate(`markNode('s1',true)`);
  const backup = await evaluate('backupJSON()');
  await choose('backup.json', backup.replace('"app":"tirumantira-vazhi"', '"app":"kural-vazhi"'));
  ok('a Kural Vazhi backup is refused', await until(`document.querySelector('#restoreReview').textContent.includes('unchanged') && nodeDone('s1')`));
  await choose('kural-vazhi-2026-01-01.json', backup);
  ok('an older Kural Vazhi backup is refused by its name', await until(`document.querySelector('#restoreReview').textContent.includes('unchanged') && !pendingBackup`));
  await evaluate(`markNode('s2',true)`);
  await choose('tirumantira-vazhi-backup.json', backup);
  ok('restore waits for confirmation', await until(`!!pendingBackup && nodeDone('s2')`));
  await evaluate(`document.querySelector('[data-act=restore-cancel]').click()`);
  ok('restore can be cancelled', await evaluate(`!pendingBackup && nodeDone('s2') && document.querySelector('#restoreReview').textContent===''`));
  await choose('tirumantira-vazhi-backup.json', backup);
  await until('!!pendingBackup');
  await evaluate(`document.querySelector('[data-act=restore-confirm]').click()`);
  await reload('#record');
  ok('a confirmed restore survives reload', await evaluate(`nodeDone('s1') && !nodeDone('s2') && state.replacedAt>0`));

  // Two tabs: both keep their work, and a tab in use isn't redrawn under the learner
  const { result: { targetId } } = await send('Target.createTarget', { url: url + '#mantiram-500', background: true });
  const { result: { sessionId: other } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await until(`document.readyState==='complete' && !!document.querySelector('#kAtt')`, other);
  await evaluate(`document.querySelector('#kAtt').value='half a thought'`, other);
  await evaluate(`kReview(5,true);persist()`);
  ok('a second tab picks up the change', await until('kp(5)===2', other));
  ok('and keeps what was being written', await evaluate(`document.querySelector('#kAtt').value==='half a thought'`, other));
  await evaluate(`kReview(6,true);persist()`, other);
  ok('both tabs are saved', await until(`{const s=JSON.parse(localStorage.getItem(LS));s.kr[5]?.p===2 && s.kr[6]?.p===2}`));
  await send('Target.closeTarget', { targetId });

  // Reset, then storage that can't be read
  await reload('#record');
  await evaluate(`document.querySelector('[data-act=reset]').click();document.querySelector('[data-act=reset-yes]').click()`);
  await reload('#record');
  ok('reset clears saved progress', await evaluate(`!nodeDone('s1') && !kp(5) && !unreadable`));
  await evaluate(`localStorage.setItem(LS,'{"v":3,"kr":{"7":')`);
  await reload('#sit');
  await evaluate(`markNode('s1',true)`);
  ok('damaged progress is kept and the learner is told', await evaluate(`localStorage.getItem(LS)==='{"v":3,"kr":{"7":' && !document.querySelector('#saveWarning').hidden`));
  ok('zero runtime page exceptions', pageErrors.length === 0, pageErrors.join('; '));
  ws.close();
} catch (e) {
  fails++;
  console.log('FAIL smoke error:', e.message);
} finally {
  proc.kill();
}
console.log(fails ? `\n${fails} FAILURES` : '\nSMOKE PASS');
process.exit(fails ? 1 : 0);
