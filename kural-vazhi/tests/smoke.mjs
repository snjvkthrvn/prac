// Live browser smoke test: loads the built page in headless Chrome (CDP),
// checks the Sit page renders, opens the Pronunciation Lab, and records from a
// fake microphone device. Run: node tests/smoke.mjs (after python3 build.py)
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333 + Math.floor(Math.random() * 500);
const url = new URL('../index.html', import.meta.url).href;
const dir = mkdtempSync(join(tmpdir(), 'kv-smoke-'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`,
  '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'],
  { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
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
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text + ' ' + (r.result.exceptionDetails.exception?.description || ''));
    return r.result?.result?.value;
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url });
  await sleep(3500);

  ok('page has app content', await evaluate(`document.querySelector('#app').innerText.length > 100`));
  ok('Sit page shows sitting plan', await evaluate(`document.querySelector('#app').innerText.includes('sitting')`));
  ok('fonts are self-hosted (no external font links)', await evaluate(`![...document.querySelectorAll('link')].some(l => /fonts\\.googleapis|fonts\\.gstatic/.test(l.href))`));
  ok('Lab button present', await evaluate(`!!document.querySelector('[data-act="lab"]')`));
  await evaluate(`document.querySelector('[data-act="lab"]').click()`);
  await sleep(800);
  ok('player opened for lab', await evaluate(`!!document.querySelector('#player:not([hidden])')`));
  const playerText = await evaluate(`document.querySelector('#player').innerText`);
  ok('lab shows pronunciation screen', /Pronunciation|How many beats|Say it/.test(playerText), playerText.slice(0, 80).replace(/\n/g, ' '));
  ok('MediaRecorder available', await evaluate(`typeof MediaRecorder !== 'undefined'`));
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
  ws.close();
} catch (e) {
  fails++;
  console.log('FAIL smoke error:', e.message);
} finally {
  proc.kill();
}
console.log(fails ? `\n${fails} FAILURES` : '\nSMOKE PASS');
process.exit(fails ? 1 : 0);
