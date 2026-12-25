// Minimal CDP driver for the offline page. Node 22+ supplies fetch and WebSocket.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';

const chrome = process.env.CHROME || ({
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
})[process.platform] || 'google-chrome';
const base = new URL('../index.html', import.meta.url).href;

async function until(condition, label) {
  const deadline = Date.now() + 10000;
  do {
    if (await condition()) return;
    await delay(50);
  } while (Date.now() < deadline);
  throw new Error('Timed out waiting for ' + label);
}

export async function withBrowser(test) {
  const profile = mkdtempSync(join(tmpdir(), 'kv-smoke-'));
  const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio',
    '--disable-background-networking', '--disable-extensions', '--remote-debugging-port=0',
    '--user-data-dir=' + profile, '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream', 'about:blank'],
    { stdio: 'ignore', windowsHide: true });
  let ws, launchError;
  proc.on('error', e => { launchError = e; });
  const closed = new Promise(resolve => proc.once('close', resolve));
  try {
    let page;
    await until(async () => {
      if (launchError) throw launchError;
      try {
        const port = Number(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]);
        const response = await fetch('http://127.0.0.1:' + port + '/json/list');
        page = (await response.json()).find(t => t.type === 'page');
        return !!page;
      } catch { return false; } // Chrome is still starting up.
    }, 'Chrome (set CHROME to its executable path)');
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let seq = 0;
    const pending = new Map(), errors = [];
    ws.onmessage = event => {
      const m = JSON.parse(event.data);
      if (m.method === 'Runtime.exceptionThrown') {
        const e = m.params.exceptionDetails;
        errors.push(e.exception?.description || e.text);
      }
      if (pending.has(m.id)) {
        pending.get(m.id)(m);
        pending.delete(m.id);
      }
    };
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const id = ++seq;
      const timeout = setTimeout(() => reject(new Error('Timed out on ' + method)), 10000);
      pending.set(id, m => {
        clearTimeout(timeout);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
    const js = async (expression, sessionId) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const wait = expression => until(() => js(expression), expression);
    const secondTab = async hash => {
      const { targetId } = await send('Target.createTarget', { url: base + hash, background: true });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      await send('Runtime.enable', {}, sessionId);
      const evaluate = expression => js(expression, sessionId);
      await until(() => evaluate('document.readyState==="complete" && !!document.querySelector("#app h1")'), 'second tab');
      return { js: evaluate, close: () => send('Target.closeTarget', { targetId }) };
    };
    const go = async hash => {
      const url = base + hash;
      await send('Page.navigate', { url });
      await wait('location.href===' + JSON.stringify(url) + ' && document.readyState==="complete" && !!document.querySelector("#app h1")');
      await js('document.fonts.ready.then(() => true)');
    };
    const click = selector => js('document.querySelector(' + JSON.stringify(selector) + ').click()');
    const input = (selector, value) => js('(()=>{const el=document.querySelector(' + JSON.stringify(selector) +
      ');el.value=' + JSON.stringify(value) + ';el.dispatchEvent(new Event("input",{bubbles:true}))})()');
    const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await send('Page.enable');
    await send('Runtime.enable');
    await test({ js, go, wait, click, input, size, send, secondTab });
    assert.deepEqual(errors, [], 'Unexpected browser exceptions: ' + errors.join('\n'));
  } finally {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ id: -1, method: 'Browser.close' }));
    ws?.close();
    await Promise.race([closed, delay(800)]);
    if (proc.exitCode === null) proc.kill();
    await closed;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
