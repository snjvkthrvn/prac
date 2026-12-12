// Run after building with Node 22+ and Chrome. All progress lives in a temporary profile.
import assert from 'node:assert/strict';
import { withBrowser } from './browser.mjs';

await withBrowser(async ({ js, go, wait, click, input, size, send }) => {
  const check = async (label, expression) => {
    assert.ok(await js(expression), label);
    console.log('ok', label);
  };
  const pl = action => click('#player [data-pl="' + action + '"]');
  const exit = async () => { await pl('quit'); await pl('leave'); };

  await go('#sit');
  await check('first visit shows a lesson without a blocking dialog',
    '!!document.querySelector("[data-welcome=read]") && !document.querySelector(".sheet-root")');
  await check('self-contained fonts', '!document.querySelector("link[rel=stylesheet]") && document.fonts.size>0');
  for (const [width, height] of [[320, 640], [390, 844], [1280, 800]]) {
    await size(width, height);
    await check('sitting fits at ' + width, `document.documentElement.scrollWidth <= innerWidth &&
      document.querySelector('[data-sit]').getBoundingClientRect().bottom <=
        (document.querySelector('.bnav').getBoundingClientRect().top || innerHeight)`);
  }
  await click('[data-len=short]');
  await click('[data-sit]');
  await check('chosen sitting opens with the correct plan', 'SES.plan === displayedPlan && SES.plan.lens.focus === 15');
  await pl('continue');
  await exit();
  await check('leaving setup does not create a sitting', 'logOn(dayKey()).n===0 && !firstSitDay()');

  await click('[data-study]');
  await check('quick study opens the vowel lesson', '!!document.querySelector(".scr-sstudy") && SES.kind==="study"');
  await pl('continue');
  // Complete a randomized lesson through the real controls.
  for (let i = 0; i < 20 && await js('SES.queue[SES.i].t==="pick"'); i++) {
    const answer = await js('SES.queue[SES.i].ans');
    await click('[data-pl=opt][data-i="' + answer + '"]');
    await pl('check');
    await pl('continue');
  }
  await check('finishing a lesson updates the path', 'nodeDone("s1") && !!document.querySelector(".scr-rest")');
  await pl('continue');
  await pl('close');
  await send('Page.reload');
  await wait('document.querySelector("#sitH")?.textContent === "The eighteen consonants"');
  await check('the next lesson survives a reload', 'nodeDone("s1") && prefs.len==="short"');

  await go('#record');
  await click('button[data-theme=dark]');
  await go('#kural');
  await click('[data-pal="1"]');
  await check('explicit theme does not intercept book selection', 'libPal===1 && document.documentElement.dataset.theme==="dark"');
  await input('#libQ', 'அ');
  await wait('!!document.querySelector(".lib-pages")');
  await click('[data-page="1"]');
  await click('[data-page="1"]');
  const id = await js('document.querySelector(".kres").id');
  await check('page three reaches results beyond the former limit', 'libPage===2 && document.querySelectorAll(".kres").length===20');
  await click('.kres');
  await wait('view==="kread"');
  await click('.crumbs [href="#kural"]');
  await wait('view==="kural"');
  assert.equal(await js('document.activeElement.id'), id);
  await click('#libReset');
  await input('#libQ','௩௯௧');
  await js('document.querySelector("#libSearch").requestSubmit()');
  await wait('view==="kread" && curK.n===391');
  await click('[data-bookmark]');
  await go('#kural');
  await send('Page.reload');
  await wait('document.querySelector("#libSaved")?.innerText.includes("1") && !libQ');
  await click('#libSaved');
  await check('bookmarks survive a reload', '!!document.querySelector("#result-391") && savedCount()===1');
  await click('#result-391');
  await wait('view==="kread"');
  await click('[data-bookmark]');
  await check('removing a bookmark leaves learning progress alone', 'savedCount()===0 && !kp(391)');
  await go('#record');
  const selectBackup = text => js(`(() => {
    const transfer=new DataTransfer(), field=document.querySelector('#impFile');
    transfer.items.add(new File([${JSON.stringify(text)}], 'backup.json', {type:'application/json'}));
    field.files=transfer.files;field.dispatchEvent(new Event('change',{bubbles:true}));
  })()`);
  await selectBackup('{"oops":true}');
  await wait('document.querySelector("#restoreReview").textContent.includes("unchanged")');
  await check('invalid backup leaves progress intact', 'nodeDone("s1") && !pendingBackup');
  const snapshot = await js('backupJSON()');
  await js('markNode("s2",true)');
  await selectBackup(snapshot);
  await wait('!!pendingBackup');
  await check('restore waits for confirmation', 'nodeDone("s2")');
  await click('[data-act=restore-cancel]');
  await check('cancel preserves current progress', 'nodeDone("s2") && !pendingBackup');
  await selectBackup(snapshot);
  await wait('!!pendingBackup');
  await click('[data-act=restore-confirm]');
  await send('Page.reload');
  await wait('document.querySelector("#impFile") && !nodeDone("s2")');
  await check('confirmed restore survives reload', 'nodeDone("s1") && !nodeDone("s2") && state.replacedAt>0');
  await go('#sit');
  await check('return to the last couplet', '!!document.querySelector(\'.reading-link[href="#kural-391"]\')');
  await go('#path');
  for (const n of [66, 788]) {
    await click('[data-study*="k' + n + '"]');
    await pl('continue');
    await input('[data-wi]', '   ');
    await check('blank guesses stay disabled', 'document.querySelector("[data-pl=wopen]").disabled');
    await input('[data-wi]', 'my guess');
    await pl('wopen');
    await check('guess unlocks Kural ' + n, 'document.querySelector(".wk-yours")?.textContent.includes("my guess")');
    await exit();
  }
  await go('#sit');
  await click('[data-act=lab]');
  await check('pronunciation lab opens in dark mode', 'SES.kind==="lab" && !document.querySelector("#player").hidden');
  await check('MediaRecorder available with a fake device', 'typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices');
  await js(`(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const done = new Promise(resolve => rec.ondataavailable = e => resolve(e.data.size));
    rec.start(); await new Promise(resolve => setTimeout(resolve, 300)); rec.stop();
    stream.getTracks().forEach(t => t.stop());
    if (!await done) throw new Error('Fake microphone returned no bytes');
  })()`);
  await exit();
});
console.log('SMOKE PASS');
