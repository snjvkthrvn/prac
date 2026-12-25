// Run after building with Node 22+ and Chrome. All progress lives in a temporary profile.
import assert from 'node:assert/strict';
import { withBrowser } from './browser.mjs';

await withBrowser(async ({ js, go, wait, click, input, size, send, secondTab }) => {
  const check = async (label, expression) => {
    assert.ok(await js(expression), label);
    console.log('ok', label);
  };
  const pl = action => click('#player [data-pl="' + action + '"]');
  const exit = async () => { await pl('quit'); await pl('leave'); };
  const key = async (key, windowsVirtualKeyCode) => {
    const event = { key, code: key, windowsVirtualKeyCode };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event, text: key === 'Enter' ? '\r' : '' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
  };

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
  await js('document.querySelector("[data-sit]").focus()');
  await click('[data-sit]');
  await check('chosen sitting opens with the correct plan', 'SES.plan === displayedPlan && SES.plan.lens.focus === 15');
  await check('focus moves into the lesson', 'document.activeElement.matches("#player h2") && app.inert');
  await pl('continue');
  await click('.checks input');
  await key('Escape', 27);
  await key('Tab', 9);
  await check('tab stays in the exit dialog', 'document.activeElement.dataset.pl==="leave"');
  await key('Tab', 9);
  await key('Enter', 13);
  await check('keep going preserves the form', '!SES.confirm && document.querySelector(".checks input").checked');
  await exit();
  await check('focus returns to the launching control', 'document.activeElement.matches("[data-sit]") && !app.inert');
  await check('leaving setup does not create a sitting', 'logOn(dayKey()).n===0 && !firstSitDay()');

  await click('[data-study]');
  await check('quick study opens the vowel lesson', '!!document.querySelector(".scr-sstudy") && SES.kind==="study"');
  await click('[data-pl=sound][data-say="ஆ"]');
  await check('a vowel shows the example and its source', `document.querySelector('#soundExample').textContent.includes('ஆக்கம்')
    && document.querySelector('#soundExample').textContent.includes('Kural 31')`);
  await pl('continue');
  await js('document.querySelector("[data-pl=opt]").focus()');
  await key('Enter', 13);
  await check('Enter selects the focused choice', 'SES.sel===0 && document.activeElement.ariaChecked==="true"');
  await key('ArrowDown', 40);
  await check('arrow keys move focus and select', 'SES.sel===1 && document.activeElement.dataset.i==="1"');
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
  await input('#kAtt','A first guess');
  await click('[data-kpick]');
  await input('#keepG','learn');
  await click('[data-tr=iso]');
  await check('changing guide keeps both drafts without submitting them', `document.querySelector('#kAtt').value==='A first guess'
    && document.querySelector('#keepG').value==='learn' && getAttempt(391)===null && !wdLive().length`);
  await go('#kural-392');
  await check('another couplet has its own draft', 'document.querySelector("#kAtt").value===""');
  await go('#kural-391');
  await click('[data-katt]');
  await click('[data-kredo]');
  await input('#kAtt','Another guess');
  await click('[data-kcancel]');
  await check('cancel editing keeps the saved reading', 'getAttempt(391)==="A first guess"');
  await click('#keepForm [type=submit]');
  await js("wdAdd('உலகு','',1);wdAdd('முதல்','',1);persist()");
  await go('#words');
  await input('#wordsQ','learn');
  await input('[data-gloss="w:முதல்"] input','first');
  await input('[data-gloss="w:உலகு"] input','world');
  await click('[data-gloss="w:உலகு"] [type=submit]');
  await check('saving one gloss keeps sibling drafts and filters',
    `document.querySelector('[data-gloss="w:முதல்"] input').value==='first' &&
      document.querySelector('#wordsQ').value==='learn' && document.querySelectorAll('.wl:not([hidden])').length===1`);
  await input('#wordsQ','');
  const due = await js("state.wd['w:உலகு'].d");
  await click('[data-wedit="w:உலகு"]');
  await input('[data-gloss="w:உலகு"] input','the world');
  await click('[data-gloss="w:உலகு"] [type=submit]');
  await click('[data-wdel="w:உலகு"]');
  await check('word removal takes effect', "!wdLive().includes('w:உலகு')");
  await click('[data-wundo]');
  await check('edit and undo preserve review timing',
    `wdLive().includes('w:உலகு') && state.wd['w:உலகு'].d===${due} && state.wd['w:உலகு'].g==='the world'`);
  await input('#famQ','அ');
  await wait('!!document.querySelector("#moreFamily")');
  await click('#moreFamily');
  await check('single-letter families expand beyond sixty matches', `document.querySelectorAll('.fam-w').length>60
    && document.activeElement.matches('.fam-w') && !document.querySelector('.fam-w[href$="undefined"]')`);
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
  await size(320, 640);
  await click('[data-study*="s2"]');
  await click('[data-pl=sound][data-say="ழ்"]');
  await check('consonant selection brings its example into view',
    `document.querySelector('#soundExample').getBoundingClientRect().bottom<=document.querySelector('.pl-foot').getBoundingClientRect().top+1
    && document.querySelector('#soundExample').textContent.includes('மழலைச்சொல்')`);
  await exit();
  await js('bVoice=null;tts=null;decideSpeech()');
  await click('[data-study*="s5"]');
  await check('the first couplet has all seven feet', 'document.querySelectorAll(".scr-sstudy .say-row").length===7');
  await pl('continue');
  await check('without audio the learner is invited to read aloud',
    'document.querySelector(".scr-listen").innerText.includes("Read each line slowly") && !document.querySelector("[data-pl=lplay]").offsetHeight');
  await js("bVoice={lang:'ta-IN'};decideSpeech()");
  await check('late device voice makes playback available without replacing the page',
    'document.querySelector(".scr-listen").innerText.includes("Listen, then speak along") && document.querySelector("[data-pl=lplay]").offsetHeight>0');
  await js('bVoice=null;decideSpeech()');
  await exit();
  await size(390, 844);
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
  await exit();
  // Exercise the actual recording screen using Chrome's simulated device.
  const lab = () => js(`startRun({kind:'lab',queue:[pronQueue().find(e=>e.t==='record'),{t:'summary'}]})`);
  await size(320, 640);
  await lab();
  await pl('rec');
  await wait('recState?.rec?.state==="recording"');
  await js('window.track=recState.stream.getAudioTracks()[0]; new Promise(r=>setTimeout(r,400))');
  await pl('rec');
  await wait('document.querySelector("#player audio")?.readyState>0');
  await check('stopping the take releases the microphone and prepares a waveform',
    'track.readyState==="ended" && !recState && SES.queue[SES.i].wave?.length===48');
  await pl('rate');
  await check('pronunciation feedback fits the screen',
    'document.querySelector(".pl-foot").scrollWidth<=innerWidth && !!document.querySelector("[data-pl=atag]")');
  await pl('atag');
  await check('leaving the word clears the recording', '!SES.queue[0].own && !document.querySelector("#player audio")');
  await pl('close');
  await lab();
  await js(`navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{
    window.grant=()=>resolve({getTracks:()=>[{stop(){window.released=true}}]});
  });true`);
  await pl('rec');
  await exit();
  await js('window.grant()');
  await check('a late microphone grant is released after exit', 'window.released && !recState && !SES');

  await js('markNode("k391",true);kReview(391,true);setAnchor(2)');
  await go('#kural-391');
  await click('[data-pickk]');
  await go('#sit');
  await check('a known couplet can be picked for the next sitting', 'displayedPlan.pearl.n===391');
  await click('[data-sit]');
  await exit();
  await check('revisiting one couplet keeps the anchor and choice', 'ancCh()===2 && displayedPlan.pearl.n===391');
  await click('[data-auto-lesson]');
  await check('the suggested lesson can be restored', 'displayedPlan.pearl.id==="s2"');

  await go('#kural-10');
  await input('#kAtt','unfinished');
  await js('document.querySelector("#kAtt").focus();document.activeElement.setSelectionRange(2,6)');
  const other = await secondTab('#kural-11');
  await other.js('document.querySelector("[data-bookmark]").click()');
  await wait('isSaved(11)');
  await check('progress arriving from another tab preserves the active draft and selection',
    `document.activeElement.id==='kAtt' && document.activeElement.value==='unfinished' &&
      document.activeElement.selectionStart===2 && document.activeElement.selectionEnd===6`);
  await click('[data-bookmark]');
  await other.close();
  await js('window.beforeTabsReload=true');
  await send('Page.reload');
  await wait('!window.beforeTabsReload && document.querySelector("[data-bookmark]")?.ariaPressed==="true"');
  await check('independent bookmarks in two tabs both survive reload', 'isSaved(10) && isSaved(11)');
  await go('#sit');

  // Advance only the page clock. Use the real controls, timer tick and save path.
  await size(390, 844);
  await js('window.clock=Date.now();Date.now=()=>clock;window.before=logOn(dayKey())');
  await click('[data-len=short]');
  await click('[data-sit]');
  await pl('continue');
  await input('#gTarget','Remember the consonants');
  await pl('continue');
  await js('clock+=30000');
  await pl('wander');
  await pl('continue');
  await key('Escape',27);
  await js('clock+=30000');
  await pl('keep');
  await js('clock+=840000;tick()');
  await check('focus timer lets the learner finish the current question', 'SES.timeUp && SES.queue[SES.i].t==="pick"');
  const answer = await js('SES.queue[SES.i].ans');
  await click('[data-pl=opt][data-i="'+answer+'"]');
  await pl('check');
  await pl('continue');
  await check('time limit leads to teach-back without premature credit', '!!document.querySelector(".scr-teach") && !nodeDone("s2")');
  await input('#tbE','I remember three families.');
  await pl('topen');
  await click('[data-pl=trate][data-v="1"]');
  await pl('continue');
  await check('rest opens after self-rating', '!!document.querySelector(".scr-rest") && document.querySelector("[data-pl=continue]").disabled');
  await js('clock+=12*60000');
  await wait('!!document.querySelector(".scr-rest") && !document.querySelector("[data-pl=continue]").disabled');
  await pl('continue');
  await check('one sitting records only active focus time',
    '!!document.querySelector(".scr-summary") && logOn(dayKey()).f===before.f+870 && logOn(dayKey()).n===before.n+1 && logOn(dayKey()).w===before.w+1');
  await pl('close');
  await check('the next sitting starts with the teach-back gap',
    'displayedPlan.items[0].kind==="gap" && displayedPlan.items[0].g.id==="s2"');

  await go('#record');
  await click('#setTaOnly');
  await go('#kural-391');
  await check('reading in Tamil keeps personal notes and hides the verse translation',
    `document.querySelector('.att-mine').textContent.includes('A first guess') &&
      !document.querySelector('.kpope,.kprose') && !!document.querySelector('.ta-prose')`);
  await go('#kural-500');
  await click('[data-studyk]');
  await pl('continue');
  await input('#attIn','என் கருத்து');
  await pl('ashow');
  await check('practice respects Tamil-only mode', '!document.querySelector("#player .kpope,#player .kprose") && getAttempt(500)==="என் கருத்து"');
  await pl('continue');
  await check('collection keeps translations hidden', '!document.querySelector(".scr-collect .col-ref")');
  await pl('continue');
  await check('two halves of the verse replace English cues',
    '!!document.querySelector(".q-kural") && document.querySelectorAll(".ex-opt .ol[lang=ta]").length===4');
  await exit();

  // A blocked storage API must not leave a new learner stuck at "Try first".
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'Storage.prototype.setItem=()=>{throw new DOMException("Storage full","QuotaExceededError")}',
  });
  await js('localStorage.clear()');
  await send('Page.reload');
  await wait('document.querySelector("#saveWarning")?.hidden===false');
  await go('#kural-1');
  await click('[data-klook]');
  await check('readings remain usable when browser storage is full',
    'writeFailed && !unreadable && getAttempt(1)==="" && !!document.querySelector(".kpope")');
  await go('#record');
  await selectBackup(snapshot);
  await wait('!!pendingBackup');
  await click('[data-act=restore-confirm]');
  await check('a failed restore leaves the current session untouched',
    '!nodeDone("s1") && !!pendingBackup && !document.querySelector("#saveWarning").hidden');
});
console.log('SMOKE PASS');
